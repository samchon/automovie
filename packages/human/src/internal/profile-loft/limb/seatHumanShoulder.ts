import { AutoMovieGeometrySolidVector, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { bridgeHumanShoulder } from "./bridgeHumanShoulder";
import type { tautHumanShoulder } from "./tautHumanShoulder";

type Point = AutoMovieVector3Tuple;
type Rows = IHumanSkinSketch["rows"];

/**
 * Lay the root of an arm on the actual trunk before lofting. Each arm arrives as a left one, in its own joint frame.
 *
 * Past the seam of `tautHumanShoulder` the front and the back of the arm come out to the taut skin that runs from the trunk to the deltoid,
 * and before it they lie under the skin of the trunk, ever deeper towards the root. So the trunk alone shows the blade and the chest wall, the
 * arm alone the deltoid, and both have one position and one slope at the seam. Only the depth moves. The acromion, the outer side
 * and the axillary tape with everything below it stay.
 *
 * @param columns The skin of the trunk as `shoulderHumanTrunk` runs it out to the arm.
 * @param half Mean radius of the arm where it joins the trunk.
 */
export function seatHumanShoulder(
  rows: Rows, skin: tautHumanShoulder.ITaut, columns: readonly (readonly Point[])[], joints: Readonly<Record<string, Point>>,
  body: seatHumanShoulder.IBody, half: number,
  notes?: IAutoMovieConstructionDiagnostic[],
  tolerance: number = 1000 * HUMAN_SKIN_ACCURACY,
): Rows {
  // The dive and any return across the wall share the same level cuts.
  let trunk: ReturnType<typeof skin.over> | undefined;
  let offset: number | undefined;
  const read = rootOf(rows, joints, body, skin, half);
  // ESTIMATE: ease out from the seam over the inset of a round arm
  // at the original support bearing. This span scales with the arm,
  // independently of how many sections run across it.
  const span = half * (1 - Math.sqrt(1 - FACING * FACING));
  interface IAdvance {
    readonly full: number;
    readonly past: number;
    section: number | undefined;
    roll: number;
  }
  interface IFront {
    readonly facing: number;
    advance?: IAdvance;
  }
  interface IContact {
    readonly i: number;
    readonly length: number;
    readonly reach: number;
    readonly incline: number;
    readonly run: [number, number][];
  }
  const faces: readonly [IFront[][], IFront[][]] = [[], []];
  const endFacing: number = Math.SQRT1_2;
  const next: Point[][] = rows.map((row) => [...row]);
  const width = rows[0]!.length;
  const cells = new Set<number>();
  const mark = (i: number, k: number): void => {
    const left = (k + width - 1) % width;
    cells.add((i - 1) * width + left);
    cells.add((i - 1) * width + k);
    cells.add(i * width + left);
    cells.add(i * width + k);
  };
  for (let k = 0; k < rows[0]!.length; ++k) {
    const reads = rows.map((_, i) => read(i, k));
    const end = reads.reduce((far, at, i) => (at ? i : far), -1);
    for (const [faceIndex, sign] of ([1, -1] as const).entries()) {
      const sideFace = faces[faceIndex]!;
      // Taut skin needs the deltoid at its other end. On the inner side of the arm the rows farther out face the ribs and stay, so those
      // nearer to the trunk stay as well. Moved alone they would leave the next row by the depth of the chest.
      for (let i = end, facing = 1, forward = 1; i >= 0; --i) {
        const at = reads[i];
        if (!at) continue;
        facing = Math.min(facing, AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, FACING, sign * at.normal[2]));
        forward = Math.min(forward, sign * at.normal[2]);
        sideFace[i] ??= [];
        sideFace[i]![k] = { facing: forward };
        if (!facing && !at.cover) continue;
        const point = rows[i]![k]!;
        const own = sign * (point[2] - skin.head[2]);
        const past = skin.seam(point);
        // The inner root of an oblique arm turns upwards before it
        // meets the clavicle. Its outer neighbours can face the ribs,
        // but the crest must still fit under the measured shoulder.
        // The humeral head can lie forward of the acromion. As the
        // root rises under the clavicle, keep the two faces apart
        // about the fitted crest. A floor about the head instead
        // leaves a spike of arm protruding through the shoulder.
        const centre = at.cover && past < 0
          ? sign * at.cover * (offset ??= skin.crest - skin.head[2])
          : 0;
        const cover = own > centre && past < 0 ? at.cover : 0;
        if (!facing && !cover) continue;
        const weight = skin.weight(point, at.above);
        const out = weight ? own + weight * Math.max(0, skin.taut(point, sign) - own) : own;
        // Pulling a flank onto the taut skin can carry it across the
        // oblique seam. The seam is a plane, so its deepest crossing
        // along this travel is at one of the ends. Keep the original
        // dive if the pull takes this flank away from the trunk.
        const lift = sign * facing * at.share * (out - own);
        const buried = lift === 0 ? past
          : Math.min(past, skin.seam([point[0], point[1], point[2] + lift]));
        let depth = out;
        if (buried < 0) {
          trunk ??= skin.over(columns);
          const dive = Math.min(DEEP * half, skin.dive(-buried));
          const gap = trunk(point, sign) - out;
          // Where the wall falls short, take the full quadratic dive.
          // Ease out across twice that depth as the wall overtakes the
          // arm. The cubic's steepest slope is 3/4, so clearance never
          // decreases and the arm already far under the wall stays put.
          const retreat = gap <= 0 ? dive : gap >= 2 * dive ? 0
            : dive * AutoMovieGeometryUnitStepOperations.smoothstepBetween(2 * dive, 0, gap);
          const kept = centre + KEPT * (own - centre);
          depth = Math.min(out, Math.max(out - retreat, kept));
        }
        const [x, y, z] = next[i]![k]!;
        // The outward move already carries the ridge weight through skin.weight.
        const inward = facing * at.ridge;
        const amount = depth < own ? inward + (1 - inward) * cover : facing;
        if (buried > 0 && depth > own) {
          const full: number = z + sign * at.share * (depth - own);
          sideFace[i]![k]!.advance = { full, past: buried, section: forward >= endFacing ? full : undefined, roll: 0 };
        }
        const depthAt = z + sign * amount * at.share * (depth - own);
        if (depthAt !== z) {
          next[i]![k] = [x, y, depthAt];
          mark(i, k);
        }
      }
    }
  }

  // Both axillary folds (anterior pectoral and posterior latissimus/teres)
  // share a single transition from the blocked side to the supported face.
  // ESTIMATE: finish where the way out points as much forward/back as across.
  // Locate both ends between bearings, then measure on the arm itself,
  // independent of the column spacing.
  for (const [faceIndex, sign] of ([1, -1] as const).entries()) {
    const face = faces[faceIndex]!;
    const contacts: IContact[] = [];
    const flank = (i: number, start: number, step: number): void => {
      const row: readonly Point[] = rows[i]!;
      const samples: IFront[] = face[i]!;
      const run: [number, number][] = [];
      let length: number = 0;
      let first: number = 0;
      let last: number;
      let along: number;
      let k: number = start;
      for (;;) {
        const l: number = (k + step + width) % width;
        const a: number = samples[k]!.facing;
        const b: IFront | undefined = samples[l];
        // Follow the connected flank to its first supported crossing.
        // Interior dips change neither end unless they block the lift.
        if (!b || b.facing <= 0 || !b.advance) return;
        const chord: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(row[l]!, row[k]!));
        if (b.facing >= endFacing) {
          if (a <= 0) return;
          const t: number = (endFacing - a) / (b.facing - a);
          last = row[k]![1] + t * (row[l]![1] - row[k]![1]);
          along = length + chord;
          length += chord * t;
          k = l;
          break;
        }
        if (a <= 0) {
          const t: number = b.facing / (b.facing - a);
          first = row[l]![1] + t * (row[k]![1] - row[l]![1]);
          length = chord * t;
        } else length += chord;
        run.push([l, length]);
        k = l;
      }
      if (length <= 0) return;
      for (const [c, distance] of run) {
        const at: IAdvance = samples[c]!.advance!;
        const base: number = row[c]![2];
        // The cubic weight has zero end slopes. This follows the bare
        // and fully backed tangents without leaving the gap between them.
        at.section = base + (at.full - base) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, length, distance);
      }

      // A level section touches one cut of the chest/back. An oblique one
      // passes through a succession of cuts. Carry the approach across
      // contact in proportion to the rise over the actual section.
      if (last === first) return;
      // ESTIMATE: use the arm arc from the original 30 degree bearing
      // to 45 degrees on each side, staying past the flank midpoint.
      const reach: number = Math.min(length / 2, half * Math.PI / 12);
      const incline: number = Math.abs(last - first) / length;
      while (along < length + reach) {
        run.push([k, along]);
        const l: number = (k + step + width) % width;
        if (!samples[l]?.advance || samples[l]!.facing < endFacing) break;
        along += AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(row[l]!, row[k]!));
        k = l;
      }
      contacts.push({ i, length, reach, incline, run });
    };
    face.forEach((samples, i) => samples.forEach((sample, k) => {
      if (!sample.advance || sample.facing >= endFacing) return;
      for (const step of [1, -1]) {
        const start: number = (k + width - step) % width;
        if (samples[start] && samples[start]!.facing <= 0) flank(i, start, step);
      }
    }));

    // A moving support can raise a single row above both neighbours.
    // Use signed outward depths, not the identity of the row supplying a minimum:
    // tied minima have the same effect from either direction.
    const axial = (i: number, k: number, at: IAdvance): number => {
      const z: number = sign * at.section!;
      const left: IFront | undefined = face[i - 1]?.[k];
      const right: IFront | undefined = face[i + 1]?.[k];
      if (!left || !right) return at.section!;
      const aRaw: number | undefined = left.advance?.section;
      const bRaw: number | undefined = right.advance?.section;
      if (aRaw === undefined || bRaw === undefined) return at.section!;
      const a: number = sign * aRaw;
      const b: number = sign * bRaw;
      if (z <= Math.max(a, b)) return at.section!;
      const p: Point = rows[i]![k]!;
      const u: Point = rows[i - 1]![k]!;
      const v: Point = rows[i + 1]![k]!;
      const pz: number = sign * p[2];
      const uz: number = sign * u[2];
      const vz: number = sign * v[2];
      const full: number = sign * at.full;
      // Preserve any peak already present in the arm or its full support.
      const supported: number = Math.max(0, pz - Math.max(uz, vz), full - Math.max(sign * left.advance!.full, sign * right.advance!.full));
      const excess: number = z - Math.max(a, b) - supported;
      if (excess <= 0) return at.section!;
      const before: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(p, u));
      const after: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(v, p));
      if (before <= 0 || after <= 0) return at.section!;
      const distance: number = before + after;
      const rise: number = b - a;
      // Hermite over the two chords. Limit each end slope to the
      // secant in its own direction so the cubic controls stay ordered.
      const tangent = (j: number, point: Point, height: number, dir: number): number => {
        const farRaw: number | undefined = face[j]?.[k]?.advance?.section;
        if (farRaw === undefined) return rise;
        const chord: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(rows[j]![k]!, point));
        if (chord <= 0) return rise;
        const delta: number = dir * (sign * farRaw - height) * distance / chord;
        return rise > 0 ? Math.min(rise, Math.max(0, delta)) : Math.max(rise, Math.min(0, delta));
      };
      const t: number = before / distance;
      const from: number = tangent(i - 2, u, a, -1);
      const to: number = tangent(i + 2, v, b, 1);
      const height: number = a + rise * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, t) + t * (1 - t) * ((1 - t) * from - t * to);
      // Remove the excess and continue at most as far again toward
      // the interpolant. A vanishing excess cannot replace a whole
      // section. The change also vanishes at either support boundary.
      return sign * (z - Math.min(2 * excess, z - height, z - pz, full - z));
    };
    face.forEach((samples, i) => samples.forEach(({ advance, facing }, k) => {
      if (!advance || advance.section === undefined || facing >= endFacing) return;
      const [x, y, z] = next[i]![k]!;
      const height: number = axial(i, k, advance);
      // Keep the original seam classification. A wider advance must
      // also clear the oblique plane at its new end.
      const past: number = sign * (height - z) > 0 ? Math.min(advance.past, skin.seam([x, y, height])) : advance.past;
      const depth: number = z + (height - z) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, span, past);
      if (depth !== z) {
        next[i]![k] = [x, y, depth];
        if (z === rows[i]![k]![2]) mark(i, k);
      }
    }));
    // Measure the fraction of support still missing after the axial
    // adjustment. At equal distances either side of a corner, the
    // quadratic tangent to a falling line and the level beyond it
    // leaves one quarter of the incoming gap at contact. Carry that
    // fraction with zero value and slope at both ends of the round.
    for (const { i, length, reach, incline, run } of contacts) {
      const gap = (k: number): number => {
        const full: number = face[i]![k]!.advance!.full;
        const lift: number = sign * (full - rows[i]![k]![2]);
        return lift > 0 ? sign * (full - next[i]![k]![2]) / lift : 0;
      };
      const start: number = length - reach;
      let j: number = 0;
      while (j < run.length && run[j]![1] <= start) ++j;
      if (!j || j === run.length) continue;
      const [before, from] = run[j - 1]!;
      const left: number = gap(before);
      const right: number = gap(run[j]![0]);
      const to: number = Math.min(length, run[j]![1]);
      const corner: number = incline * (left + (right - left) * (start - from) / (to - from)) / 4;
      for (; j < run.length; ++j) {
        const [k, at] = run[j]!;
        const advance: IAdvance = face[i]![k]!.advance!;
        const t: number = (at - length) / reach;
        const weight: number = 1 - t * t;
        advance.roll = Math.max(advance.roll, corner * weight * weight);
      }
    }
    // Opposite flanks can share a backed sample. Read both before
    // rolling either one, taking the greater inset only once.
    face.forEach((samples, i) => samples.forEach(({ advance }, k) => {
      if (!advance?.roll) return;
      const [x, y, z] = next[i]![k]!;
      const lift: number = z - rows[i]![k]![2];
      next[i]![k] = [x, y, z - lift * advance.roll * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, span, advance.past)];
    }));
  }
  keepFacing(rows, next, cells, mark, (i, k) => faces[0][i]?.[k]?.advance !== undefined || faces[1][i]?.[k]?.advance !== undefined);
  // A tilted seam can leave a short second crossing after the arm has
  // emerged. Work on the seated operand, before it joins the trunk.
  const crossings: bridgeHumanShoulder.ICrossing[] | undefined = notes && [];
  const corrected: Point[][] = bridgeHumanShoulder(
    next, skin, (point, sign) => (trunk ??= skin.over(columns))(point, sign), span,
    (i, k, sign) => {
      const front: IFront | undefined = faces[sign === 1 ? 0 : 1][i]?.[k];
      return front && front.facing > 0 ? front.advance?.full : undefined;
    }, mark, crossings,
  );
  if (cells.size) keepFacing(next, corrected, cells, mark, () => true, rows);
  if (notes && crossings?.length) {
    // Both passes move only in depth, so every wall reading still
    // belongs to the same point after the face constraints are applied.
    let worst = tolerance;
    let witness: bridgeHumanShoulder.ICrossing | undefined;
    for (const crossing of crossings) {
      const { i, k, sign, wall } = crossing;
      const miss = sign * (wall - corrected[i]![k]![2]);
      if (miss > worst) {
        worst = miss;
        witness = crossing;
      }
    }
    if (witness) notes.push({
      node: "arm",
      contract: "the supported shoulder stays outside the trunk between exposed contacts",
      detail: `The ${witness.sign > 0 ? "anterior" : "posterior"} shoulder at row ${witness.i}, column ${witness.k} runs ${worst} mm inside the wall (limit ${tolerance} mm).`,
    });
  }
  return corrected;
}

export namespace seatHumanShoulder {
  export type IBody = tautHumanShoulder.IBody & Partial<Pick<IAutoMovieHumanBodyMeasures, "stature">>;
}

/** How much of a move each point of the root of a left arm may take, and the way out of the skin there. */
function rootOf(
  rows: Rows, joints: Readonly<Record<string, Point>>, { axillaHeight, biacromialBreadth }: seatHumanShoulder.IBody,
  skin: tautHumanShoulder.ITaut, half: number,
): (i: number, k: number) => {
  readonly share: number; readonly normal: Point; readonly above: number; readonly ridge: number; readonly cover: number;
} | undefined {
  if (axillaHeight === undefined) return () => undefined;
  const pit = skin.plane(joints, axillaHeight);
  // ESTIMATE: reserve the inset of the 45-degree arm section above
  // the measured plane, independent of the drawing's axial spacing.
  const reserve: number = half * (1 - Math.SQRT1_2);
  // Up to eight neighbours ask for the same distance. The end rows
  // need it only if the seat reaches them.
  const heights: number[][] = [];
  const rise = (i: number): number[] => {
    heights[i] ??= rows[i]!.map((p) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(pit.point, p), pit.normal));
    return heights[i]!;
  };
  return (i, k) => {
    if (!i || i === rows.length - 1) return undefined;
    const [before, row, after] = [rows[i - 1]!, rows[i]!, rows[i + 1]!];
    const point = row[k]!;
    const above = rise(i)[k]!;
    const free = above - reserve;
    if (free <= 0) return undefined;
    const ridge = skin.ridge(point);
    // ESTIMATE: the cap falls through the vertical component of a
    // radius at 45 degrees, tapering to zero at the acromion itself.
    const fall = Math.SQRT1_2 * half;
    const cover = biacromialBreadth === undefined ? 0
      : AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, fall, point[1] - skin.base + fall)
        * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 0.45 * half, biacromialBreadth / 2 - point[0]);
    if (!ridge && !cover) return undefined;
    const left = (k + row.length - 1) % row.length;
    const right = (k + 1) % row.length;
    // Keep one physical interval above the tape free of displacement
    // even on a refined grid. A tilted or unusually long cell may
    // reach it sooner on either diagonal. At its first touch both
    // the displacement and its derivative must have vanished.
    let share = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, reserve, free);
    const [low, middle, high] = [rise(i - 1), rise(i), rise(i + 1)];
    for (const height of [
      low[left]!, low[k]!, low[right]!, middle[left]!, middle[right]!,
      high[left]!, high[k]!, high[right]!,
    ]) {
      if (height <= 0) return undefined;
      // An edge no longer than the reserve has no effect on the weight.
      if (height < free) share *= AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, free, height);
    }
    const normal = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(after[k]!, before[k]!), AutoMovieGeometrySolidVector.sub(row[right]!, row[left]!)));
    return normal ? { share, normal, above, ridge, cover } : undefined;
  };
}

/**
 * Keep both diagonals of every moved cell facing out. Only z changes,
 * so a triangle's signed area projected onto its former normal is
 * affine in the three moves. Keep the moves which add area and shorten
 * only the others, with one tenth of the original area in reserve.
 * A shortened move can have supported a neighbour. Revisit just its
 * incident cells. Every correction reduces a move towards zero, where
 * all original nondegenerate faces have positive area.
 */
function keepFacing(
  rows: Rows, next: Point[][], cells: Set<number>, mark: (i: number, k: number) => void,
  advancing: (i: number, k: number) => boolean,
  reference: Rows = rows,
): void {
  const width = rows[0]!.length;
  const move = (i: number, k: number): number => next[i]![k]![2] - rows[i]![k]![2];
  // All incident faces see the same moves. Take the tightest bound
  // per vertex before updating any neighbours, including at the wrap.
  const bounds: Map<number, number> = new Map();
  const shorten = (i: number, k: number, share: number, reversed: boolean): void => {
    const index: number = i * width + k;
    const z: number = rows[i]![k]![2];
    const depth: number = z + share * move(i, k);
    const previous: number = next[i]![k]![2];
    // A sub-ulp reduction at the reserve must not cancel a complete
    // lift. A face still turned at machine precision must retreat.
    if (depth === previous && !reversed) return;
    const target: number = depth === previous ? z : depth;
    if (Math.abs(target - z) < Math.abs((bounds.get(index) ?? previous) - z)) bounds.set(index, target);
  };
  const check = (i: number, k: number, j: number, l: number): void => {
    const from = move(i, k);
    const down = move(j, k);
    const across = move(i, l);
    if (from === down && from === across) return;
    const p = reference[i]![k]!;
    const u = AutoMovieGeometrySolidVector.sub(reference[j]![k]!, p);
    const v = AutoMovieGeometrySolidVector.sub(reference[i]![l]!, p);
    const n = AutoMovieGeometrySolidVector.cross(u, v);
    const square = AutoMovieGeometrySolidVector.dot(n, n);
    if (!square) return;
    const a = n[1] * v[0] - n[0] * v[1];
    const b = n[0] * u[1] - n[1] * u[0];
    const one = -(a + b) * from;
    const two = a * down;
    const three = b * across;
    // On a second pass reserve the area against the original normal.
    // Only the new increment may give way. All changes lie on z.
    const baseline: number = reference === rows ? square : square
      + a * (rows[j]![k]![2] - reference[j]![k]![2])
      + b * (rows[i]![l]![2] - reference[i]![l]![2])
      - (a + b) * (rows[i]![k]![2] - p[2]);
    const area: number = baseline + one + two + three;
    const reserve: number = Math.min(baseline, 0.1 * square);
    if (area >= reserve) return;
    // Enter the existing reserve continuously on the exposed front.
    // Elsewhere keep the original support until a face actually turns.
    if (area > 0 && !advancing(i, k) && !advancing(j, k) && !advancing(i, l)) return;
    const lost = -(Math.min(0, one) + Math.min(0, two) + Math.min(0, three));
    const gained = Math.max(0, one) + Math.max(0, two) + Math.max(0, three);
    const share = (gained + baseline - reserve) / lost;
    if (one < 0) shorten(i, k, share, area <= 0);
    if (two < 0) shorten(j, k, share, area <= 0);
    if (three < 0) shorten(i, l, share, area <= 0);
  };
  while (cells.size) {
    for (const cell of cells) {
      const i: number = Math.floor(cell / width);
      const k: number = cell % width;
      const l: number = (k + 1) % width;
      check(i, k, i + 1, l);
      check(i, l, i + 1, k);
      check(i + 1, k, i, l);
      check(i + 1, l, i, k);
    }
    cells.clear();
    for (const [index, depth] of bounds) {
      const i: number = Math.floor(index / width);
      const k: number = index % width;
      const [x, y] = rows[i]![k]!;
      next[i]![k] = [x, y, depth];
      mark(i, k);
    }
    bounds.clear();
  }
}

/** ESTIMATE: forward share of the way out of the skin from which on the front or the back moves whole. The sides of the arm have none. */
const FACING = 0.5;
/** Own: the root lies this share of the arm's radius under the trunk at most, over twice the width of their join. */
const DEEP = 0.5;
/** Own: where the trunk is thin the root keeps this share of its own depth, so its front and its back do not meet. */
const KEPT = 0.25;
