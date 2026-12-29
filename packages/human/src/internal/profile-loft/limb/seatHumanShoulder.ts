import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanBodySketchScale } from "./humanBodySketchScale";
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
): Rows {
  // Only a point buried before the seam asks where the trunk wall ends.
  let trunk: ReturnType<typeof skin.over> | undefined;
  let offset: number | undefined;
  const read = rootOf(rows, joints, body, skin, half);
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
    for (const sign of [1, -1] as const) {
      // Taut skin needs the deltoid at its other end. On the inner side of the arm the rows farther out face the ribs and stay, so those
      // nearer to the trunk stay as well. Moved alone they would leave the next row by the depth of the chest.
      for (let i = end, facing = 1; i >= 0; --i) {
        const at = reads[i];
        if (!at) continue;
        facing = Math.min(facing, U.smoothstepBetween(0, FACING, sign * at.normal[2]));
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
            : dive * U.smoothstepBetween(2 * dive, 0, gap);
          const kept = centre + KEPT * (own - centre);
          depth = Math.min(out, Math.max(out - retreat, kept));
        }
        const [x, y, z] = next[i]![k]!;
        // The outward move already carries the ridge weight through skin.weight.
        const inward = facing * at.ridge;
        const amount = depth < own ? inward + (1 - inward) * cover : facing;
        const depthAt = z + sign * amount * at.share * (depth - own);
        if (depthAt !== z) {
          next[i]![k] = [x, y, depthAt];
          mark(i, k);
        }
      }
    }
  }
  keepFacing(rows, next, cells, mark);
  return next;
}

export namespace seatHumanShoulder {
  export type IBody = tautHumanShoulder.IBody & Partial<Pick<IAutoMovieHumanBodyMeasures, "stature">>;
}

/** How much of a move each point of the root of a left arm may take, and the way out of the skin there. */
function rootOf(
  rows: Rows, joints: Readonly<Record<string, Point>>, { axillaHeight, stature, biacromialBreadth }: seatHumanShoulder.IBody,
  skin: tautHumanShoulder.ITaut, half: number,
): (i: number, k: number) => {
  readonly share: number; readonly normal: Point; readonly above: number; readonly ridge: number; readonly cover: number;
} | undefined {
  if (axillaHeight === undefined) return () => undefined;
  const pit = skin.plane(joints, axillaHeight);
  const { step } = humanBodySketchScale(stature);
  // Up to eight neighbours ask for the same distance. The end rows
  // need it only if the seat reaches them.
  const heights: number[][] = [];
  const rise = (i: number): number[] => {
    heights[i] ??= rows[i]!.map((p) => V.dot(V.sub(pit.point, p), pit.normal));
    return heights[i]!;
  };
  return (i, k) => {
    if (!i || i === rows.length - 1) return undefined;
    const [before, row, after] = [rows[i - 1]!, rows[i]!, rows[i + 1]!];
    const point = row[k]!;
    const above = rise(i)[k]!;
    const free = above - step;
    if (free <= 0) return undefined;
    const ridge = skin.ridge(point);
    // ESTIMATE: the cap falls through the vertical component of a
    // radius at 45 degrees, tapering to zero at the acromion itself.
    const fall = Math.SQRT1_2 * half;
    const cover = biacromialBreadth === undefined ? 0
      : U.smoothstepBetween(0, fall, point[1] - skin.base + fall)
        * U.smoothstepBetween(0, 0.45 * half, biacromialBreadth / 2 - point[0]);
    if (!ridge && !cover) return undefined;
    const left = (k + row.length - 1) % row.length;
    const right = (k + 1) % row.length;
    // Keep one physical interval above the tape free of displacement
    // even on a refined grid. A tilted or unusually long cell may
    // reach it sooner on either diagonal. At its first touch both
    // the displacement and its derivative must have vanished.
    let share = U.smoothstepBetween(0, step, free);
    const [low, middle, high] = [rise(i - 1), rise(i), rise(i + 1)];
    for (const height of [
      low[left]!, low[k]!, low[right]!, middle[left]!, middle[right]!,
      high[left]!, high[k]!, high[right]!,
    ]) {
      if (height <= 0) return undefined;
      // An edge no longer than one step has no effect on the weight.
      if (height < free) share *= U.smoothstepBetween(0, free, height);
    }
    const normal = V.unit(V.cross(V.sub(after[k]!, before[k]!), V.sub(row[right]!, row[left]!)));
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
function keepFacing(rows: Rows, next: Point[][], cells: Set<number>, mark: (i: number, k: number) => void): void {
  const width = rows[0]!.length;
  const move = (i: number, k: number): number => next[i]![k]![2] - rows[i]![k]![2];
  const shorten = (i: number, k: number, share: number): void => {
    const [x, y, z] = rows[i]![k]!;
    const target = z + share * move(i, k);
    // The last fraction of a move can round back to the starting value.
    next[i]![k] = target === next[i]![k]![2] ? rows[i]![k]! : [x, y, target];
    mark(i, k);
  };
  const check = (i: number, k: number, j: number, l: number): void => {
    const from = move(i, k);
    const down = move(j, k);
    const across = move(i, l);
    if (from === down && from === across) return;
    const p = rows[i]![k]!;
    const u = V.sub(rows[j]![k]!, p);
    const v = V.sub(rows[i]![l]!, p);
    const n = V.cross(u, v);
    const square = V.dot(n, n);
    if (!square) return;
    const a = n[1] * v[0] - n[0] * v[1];
    const b = n[0] * u[1] - n[1] * u[0];
    const one = -(a + b) * from;
    const two = a * down;
    const three = b * across;
    if (square + one + two + three > 0) return;
    const lost = -(Math.min(0, one) + Math.min(0, two) + Math.min(0, three));
    const gained = Math.max(0, one) + Math.max(0, two) + Math.max(0, three);
    const share = (gained + 0.9 * square) / lost;
    if (one < 0) shorten(i, k, share);
    if (two < 0) shorten(j, k, share);
    if (three < 0) shorten(i, l, share);
  };
  for (const cell of cells) {
    cells.delete(cell);
    const i = Math.floor(cell / width);
    const k = cell % width;
    const l = (k + 1) % width;
    check(i, k, i + 1, l);
    check(i, l, i + 1, k);
    check(i + 1, k, i, l);
    check(i + 1, l, i, k);
  }
}

/** ESTIMATE: forward share of the way out of the skin from which on the front or the back moves whole. The sides of the arm have none. */
const FACING = 0.5;
/** Own: the root lies this share of the arm's radius under the trunk at most, over twice the width of their join. */
const DEEP = 0.5;
/** Own: where the trunk is thin the root keeps this share of its own depth, so its front and its back do not meet. */
const KEPT = 0.25;
