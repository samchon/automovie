import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import { readDigitSection } from "../shared-topology/readDigitSection";
import { readHumanWeb } from "../shared-topology/readHumanWeb";
import { HUMAN_HAND_WEB } from "./HUMAN_HAND_WEB";
import { HUMAN_TOE_WEB } from "./HUMAN_TOE_WEB";
import type { IHumanBandFindings } from "./IHumanBandFindings";
import type { IHumanToeSkin } from "./IHumanToeSkin";
import { fitHumanBandSections } from "./fitHumanBandSections";
import { turnHumanSection } from "./turnHumanSection";

type Point = AutoMovieVector3Tuple;
type Section = ReturnType<typeof readDigitSection>;

/** ESTIMATE. Keep the existing 0.1 mm of material beyond the cutter round at every drawing precision. */
const CLEARANCE: number = 0.1;

interface IFoot {
  readonly scale: number;
  readonly toes: Readonly<Record<string, IHumanToeSkin>>;
}

/**
 * Draw one subtractive loft between each pair of neighbouring digits.
 * Use the finished, grounded, buried sections in the left drawing frame.
 * The thumb opposes the index metacarpal before the other fingers divide.
 *
 * Rows run distally from the proximal web floor (start pole, place 0)
 * through the free rim (last row, place 1). The end pole closes beyond
 * the rim. Each 24-point oval starts toward the second digit, column 12
 * faces the first. Columns 6 and 18 follow across × distal and its
 * opposite through the thickness. The section normal points proximally,
 * as it does on the two digit lofts. Reflection belongs to assembly.
 *
 * @param names Ordered from thumb or hallux towards the little digit.
 * @param foot Physical scale and two-sided contacts of the grounded toes.
 */
export function sketchHumanWebs(
  parts: Record<string, IHumanSkinSketch>, names: readonly string[],
  notes: IAutoMovieConstructionDiagnostic[], foot?: IFoot,
  accuracyMm?: number,
): void {
  for (let i = 1; i < names.length; ++i) {
    const first = names[i - 1]!;
    const second = names[i]!;
    const a = parts[first];
    const b = parts[second];
    if (!a || !b) continue;
    const node = first + "Web";
    // ESTIMATE. Start beyond the knuckle heads. The thumb web runs
    // from the first interosseous pad up to the thumb's own free root.
    const span: readonly [number, number, number, number] = foot
      ? stations(foot.toes[first]!, foot.toes[second]!)
      : first === "thumb" ? [...HUMAN_HAND_WEB.thumb, ...HUMAN_HAND_WEB.index]
        : [...HUMAN_HAND_WEB.fingers, ...HUMAN_HAND_WEB.fingers];
    const root = [readDigitSection(a, false, span[0]), readDigitSection(b, false, span[2])] as const;
    const rim = [readDigitSection(a, false, span[1]), readDigitSection(b, false, span[3])] as const;
    const gap = foot ? HUMAN_TOE_WEB.gap * foot.scale : undefined;
    const sketch = draw(a, b, root, rim, gap, { node, notes }, (reason) => notes.push({
      node, contract: "a web cut between adjacent shafts clear of both girth tapes",
      detail: `Between ${first} and ${second} at stations ${span[1]} and ${span[3]}, ${reason}.`,
    }), accuracyMm);
    if (sketch) parts[node] = sketch;
  }
}

/**
 * The pad law uses the mean of the two bone stations. If only one
 * generator reaches the other toe, its inverse fixes both addresses.
 * When the two spans are disjoint the nominal sections bound the free gap.
 */
function stations(a: IHumanToeSkin, b: IHumanToeSkin): readonly [number, number, number, number] {
  const contact = (index: 0 | 1, mean: number): readonly [number, number] => {
    const one = a.towardLittle?.[index];
    const two = b.towardHallux?.[index];
    return [one ?? 2 * mean - (two ?? mean), two ?? 2 * mean - (one ?? mean)];
  };
  const [first, second] = contact(0, HUMAN_TOE_WEB.from);
  const [last, end] = contact(1, HUMAN_TOE_WEB.to);
  return [first, last, second, end];
}

/** The same physical frame cuts both digit lofts, even at staggered knuckles. */
function draw(
  a: IHumanSkinSketch, b: IHumanSkinSketch, root: readonly [Section, Section],
  rim: readonly [Section, Section], gap: number | undefined, findings: IHumanBandFindings,
  report: (reason: string) => void,
  accuracyMm?: number,
): IHumanSkinSketch | undefined {
  const low = readHumanWeb(...root);
  const high = readHumanWeb(...rim);
  if (!low || !high) {
    report(`the transverse separation is 0 mm (required above ${CLEARANCE} mm)`);
    return;
  }
  let across = high.across;
  const delta = AutoMovieGeometrySolidVector.sub(high.point, low.point);
  const direction = AutoMovieGeometrySolidVector.sub(delta, AutoMovieGeometrySolidVector.scale(across, AutoMovieGeometrySolidVector.dot(delta, across)));
  let along = AutoMovieGeometrySolidVector.unit(direction);
  let length = AutoMovieGeometrySolidVector.norm(direction);
  if (!along || length <= CLEARANCE) {
    report(`the available length is ${length} mm (required above ${CLEARANCE} mm)`);
    return;
  }
  const separation = AutoMovieGeometrySolidVector.sub(rim[1].center, rim[0].center);
  const breadth = AutoMovieGeometrySolidVector.dot(separation, across);
  // ESTIMATE a relaxed finger gap at one tenth of the projected
  // shaft spacing. Keep the opposing walls inside their own half of
  // the interval even when the thumb has moved far from the index.
  const half = Math.min(breadth / 4, gap === undefined ? breadth / 20 : gap / 2);
  if (half <= CLEARANCE) {
    report(`the half gap is ${half} mm (required above ${CLEARANCE} mm)`);
    return;
  }
  // Protect the complete tape, including the round of the negative
  // operand. A linear support reaches its minimum at a ring vertex.
  const margin = CLEARANCE + half * HUMAN_SKIN_JOINS.relief(findings.node).share;
  const tapes = [a, b].flatMap((part) => {
    const place = part.digitStations?.girth;
    return place === undefined ? [] : [readDigitSection(part, false, place)];
  });
  const clearance = (axis: Point): number => {
    let end = Infinity;
    for (const tape of tapes)
      for (const p of tape.row) end = Math.min(end, AutoMovieGeometrySolidVector.dot(p, axis));
    return end - AutoMovieGeometrySolidVector.dot(low.point, axis) - margin;
  };
  // ESTIMATE. Reserve the final eighth of a free span to close in
  // air. When the knuckles are staggered, the plane through the two
  // ring centres can retain more of the measured transition.
  const cap = 1 + 1 / 8;
  let room = Math.min(length * cap, clearance(along));
  if (tapes.length === 2 && room < length * cap) {
    const line = AutoMovieGeometrySolidVector.sub(tapes[1]!.center, tapes[0]!.center);
    const width = AutoMovieGeometrySolidVector.dot(line, across);
    const rise = AutoMovieGeometrySolidVector.dot(line, along);
    if (width > 0 && rise !== 0) {
      const normal = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.scale(along, width), AutoMovieGeometrySolidVector.scale(across, rise)));
      const radial = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(across, width), AutoMovieGeometrySolidVector.scale(along, rise)));
      if (normal && radial && AutoMovieGeometrySolidVector.dot(radial, separation) > 2 * half) {
        const span = AutoMovieGeometrySolidVector.dot(delta, normal);
        const available = Math.min(span * cap, clearance(normal));
        if (span > CLEARANCE && available > CLEARANCE && available * length > room * span) {
          along = normal;
          across = radial;
          room = available;
          length = span;
        }
      }
    }
  }
  if (room <= CLEARANCE) {
    report(`the available depth before the girth tape is ${room} mm (required above ${CLEARANCE} mm)`);
    return;
  }
  const reach = room / cap;
  const axis: Point = along;
  const through = AutoMovieGeometrySolidVector.cross(across, axis);
  const plane = (p: Point): number => (p[0] - low.point[0]) * axis[0]
    + (p[1] - low.point[1]) * axis[1] + (p[2] - low.point[2]) * axis[2];
  const one = project(a, plane, across, through, 1, room);
  const two = project(b, plane, across, through, -1, room);
  const section = (t: number) => {
    const distance = t === cap ? room : t * reach;
    const p = AutoMovieGeometrySolidVector.add(low.point, AutoMovieGeometrySolidVector.scale(axis, distance));
    const left = one(distance);
    const right = two(distance);
    // Beyond the shorter shaft carry the exit from the paired rims.
    const x = left && right ? (left.x + right.x) / 2
      : AutoMovieGeometrySolidVector.dot(low.point, across) + AutoMovieGeometrySolidVector.dot(delta, across) * distance / length;
    let min = Math.min(left?.min ?? Infinity, right?.min ?? Infinity);
    let max = Math.max(left?.max ?? -Infinity, right?.max ?? -Infinity);
    if (!left || !right)
      for (const side of rim) for (const q of side.row) {
        const y = AutoMovieGeometrySolidVector.dot(through, q);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    const point = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.add(p, AutoMovieGeometrySolidVector.scale(across, x - AutoMovieGeometrySolidVector.dot(p, across))),
      AutoMovieGeometrySolidVector.scale(through, (min + max) / 2 - AutoMovieGeometrySolidVector.dot(p, through)));
    return { point, depth: (max - min) / 2 + 2 * half };
  };
  const places = [1 / 64, 1 / 16, 1 / 8, 1 / 4, 3 / 8, 1 / 2, 5 / 8, 3 / 4, 7 / 8, 1];
  const ring = (t: number) => {
    const { point, depth } = section(t);
    // A half ellipse has a round floor and leaves the rim tangentially.
    const scale = Math.sqrt(t * (2 - t));
    return OVAL.map(({ cos, sin }) => AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(across, half * scale * cos)),
      AutoMovieGeometrySolidVector.scale(through, depth * scale * sin)));
  };
  const rows = places.map(ring);
  let at = -1;
  let row: Point[];
  fitHumanBandSections({ from: 0, to: 1 }, places, rows, (t, column) => {
    if (t !== at) {
      row = ring(t);
      at = t;
    }
    return row[column]!;
  }, findings, accuracyMm);
  return {
    rows, places, half, start: section(0).point, end: section(cap).point,
    detail: Math.min(a.detail, b.detail, half / 2),
  };
}

/**
 * Intersect actual generators and section edges with a common plane.
 * The facing extreme and both thickness supports come from that cut.
 * Prepare projections once so each plane uses identical coordinates.
 */
function project(
  sketch: IHumanSkinSketch, plane: (p: Point) => number, across: Point, through: Point, sign: 1 | -1, room: number,
) {
  // Only a segment with an axial interval intersecting the whole
  // cut can constrain a section. Preserve the two boundary strips
  // even when neither of their rows has a point inside the interval.
  interface ISample {
    readonly z: number;
    readonly x: number;
    readonly y: number;
  }
  interface IStrip {
    readonly from: number;
    readonly to: number;
    readonly row: ISample[];
    readonly previous: ISample[] | undefined;
  }
  const strips: IStrip[] = [];
  let previous: ISample[] | undefined;
  let low: number = Infinity;
  let high: number = -Infinity;
  const width: number = sketch.rows[0]!.length;
  let last = new Float64Array(width);
  let current = new Float64Array(width);
  const section = (i: number, levels: Float64Array): ISample[] =>
    sketch.rows[i]!.map((p, j) => ({ z: levels[j]!, x: AutoMovieGeometrySolidVector.dot(across, p), y: AutoMovieGeometrySolidVector.dot(through, p) }));
  for (let i = 0; i < sketch.rows.length; ++i) {
    let from = Infinity;
    let to = -Infinity;
    for (let j = 0; j < width; ++j) {
      const z = plane(sketch.rows[i]![j]!);
      current[j] = z;
      from = Math.min(from, z);
      to = Math.max(to, z);
    }
    const start = Math.min(from, low);
    const end = Math.max(to, high);
    if (start <= room && end >= 0) {
      const row = section(i, current);
      strips.push({ from: start, to: end, row, previous: previous ?? (i ? section(i - 1, last) : undefined) });
      previous = row;
    } else previous = undefined;
    low = from;
    high = to;
    const swap = last;
    last = current;
    current = swap;
  }
  return (level: number) => {
    let x = -Infinity;
    let min = Infinity;
    let max = -Infinity;
    const edge = (a: ISample, b: ISample): void => {
      if ((a.z < level) === (b.z < level)) return;
      const t = (level - a.z) / (b.z - a.z);
      const y = a.y + (b.y - a.y) * t;
      x = Math.max(x, sign * (a.x + (b.x - a.x) * t));
      min = Math.min(min, y);
      max = Math.max(max, y);
    };
    for (const { from, to, row, previous: before } of strips) {
      if (level < from || level > to) continue;
      for (let j = 0; j < row.length; ++j) {
        edge(row[j]!, row[(j + 1) % row.length]!);
        if (before) edge(row[j]!, before[j]!);
      }
    }
    return x === -Infinity ? undefined : { x: sign * x, min, max };
  };
}

/** Ordered transverse and through-thickness coordinates of the 2D cut. */
const OVAL = Array.from({ length: 24 }, (_, i) => turnHumanSection(i * 15));
