import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { readHumanJoint } from "../readHumanJoint";
import { lineHumanShoulder } from "./lineHumanShoulder";
import { prepareHumanShoulderCut } from "./prepareHumanShoulderCut";
import type { readHumanShoulderWall } from "./readHumanShoulderWall";

type Point = AutoMovieVector3Tuple;
type Sign = 1 | -1;
/** Points of a level cut from the median outwards: the way from the median and the depth to the front or the back. */
type Course = readonly (readonly [out: number, depth: number])[];

/**
 * The taut skin over the shoulder, from the trunk to the deltoid.
 *
 * Behind, the skin runs over the shoulder blade, the teres major and the latissimus, and in front over the pectoralis major. All of them end on
 * the humerus, so no level cut goes in between the trunk and the deltoid. The section of the trunk knows only of the ribs, and that of the arm
 * only of the arm. In each level cut the skin therefore lies on the upper hull of both: it leaves the trunk where a straight edge would, and
 * meets the deltoid without an edge. The breasts lie on that skin and take no part in the hull.
 *
 * The trunk carries this skin up to a seam before the joint of the shoulder and the arm beyond it. Each dives under the other past the seam.
 *
 * @param rows The drawn rows of a left arm, used where there is no tape on which to lay the deltoid.
 * @param armRadius Mean radius of the arm where it joins the trunk.
 * @returns Nothing for a person whose heights do not tell where the armpit lies.
 */
export function tautHumanShoulder(
  { columns, bust, shoulder }: Pick<readHumanShoulderWall.IWall, "columns" | "bust" | "shoulder">,
  rows: IHumanSkinSketch["rows"], joints: Readonly<Record<string, Point>>,
  body: tautHumanShoulder.IBody, armRadius: number | undefined,
): tautHumanShoulder.ITaut | undefined {
  const { axillaHeight, acromialHeight, biacromialBreadth, sideNeckPointHeight } = body;
  if (!armRadius || armRadius <= 0 || axillaHeight === undefined || acromialHeight === undefined || acromialHeight <= axillaHeight) return undefined;
  const radius = tautHumanShoulder.radius(body);
  // The root at the humeral head carries a third more girth than the tape in the armpit, as in HUMAN_ARM_FORM.
  const half = radius ? 4 * radius / 3 : armRadius;
  const [clavicle, head, elbow] = (["leftShoulder", "leftUpperArm", "leftLowerArm"] as const).map((name) => readHumanJoint(joints, name)) as [Point, Point, Point];
  const [bone, humerus] = [AutoMovieGeometrySolidVector.sub(head, clavicle), AutoMovieGeometrySolidVector.sub(elbow, head)].map((way) => AutoMovieGeometrySolidVector.unit(way));
  const across = bone && humerus && AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(bone, humerus));
  if (!across) return undefined;
  const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, { axillaHeight });
  // The tape over the bust stays as it is.
  const low: number = Math.min(bust, axillaHeight - half / 4);
  const base = shoulder?.base ?? acromialHeight;
  if (base <= low) return undefined;
  const side = (biacromialBreadth ?? 0) / 2;
  const high = shoulder && side > shoulder.half ? Math.max(base, sideNeckPointHeight ?? base) : base;
  const levels: number = Math.max(1, Math.ceil((high - low) / LEVEL));
  const pitch: number = (high - low) / levels;
  // The buried arm follows the wall all the way to the neck. Only a
  // cut through the deltoid, though, can pull the trunk outwards.
  const cap = Math.max(0, Math.min(levels, Math.ceil((base - low) / pitch)));
  const seam = (point: Point): number => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, head), across) + SEAM * half;
  const dive = (past: number): number => (past <= 0 ? 0 : past * past / (2 * DIVE * half));
  // At 45 degrees a round shoulder recedes by (1 - cos 45°) radii, just under 0.3.
  // Ease onto and off that slope over a quarter of the descent.
  const fall = 0.3 * half;
  const ridge = ([x, y]: Point): number => {
    const top = shoulder && high > base
      ? base + (high - base) * lineHumanShoulder.rise((side - x) / (side - shoulder.half), shoulder.turn)
      : base;
    const t = (top - y) / fall;
    if (t <= 0) return 0;
    if (t < 0.25) return 2 * t * t;
    if (t <= 1) return t - 0.125;
    const end = 1.25 - t;
    return end > 0 ? 1 - 2 * end * end : 1;
  };

  /** Tell each level that an edge passes. */
  const cross = (from: Point, to: Point, last: number, met: (level: number, point: Point) => void): void => {
    const [under, over] = from[1] < to[1] ? [from, to] : [to, from];
    for (let j = Math.max(0, Math.floor((under[1] - low) / pitch) + 1); j <= last && low + j * pitch <= over[1]; ++j)
      met(j, AutoMovieGeometrySolidVector.add(under, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(over, under), (low + j * pitch - under[1]) / (over[1] - under[1]))));
  };
  /** Where each column of a wall passes the levels first, from below. */
  const cutWall = (wall: readonly (readonly Point[])[], last: number): Point[][] => {
    const cuts: Point[][] = Array.from({ length: last + 1 }, () => []);
    for (const column of wall) {
      let next: number = 0;
      for (let i = 1; i < column.length && next <= last; ++i) cross(column[i - 1]!, column[i]!, last, (level, point) => {
        if (level < next) return;
        next = level + 1;
        cuts[level]!.push(point);
      });
    }
    return cuts;
  };
  const courseOf = (points: readonly Point[], sign: Sign): Course => {
    const course: [number, number][] = [];
    for (const [x, , z] of points) {
      const depth = sign * (z - head[2]);
      if (depth >= 0 && x >= 0) course.push([x, depth]);
    }
    return course.sort((a, b) => a[0] - b[0]);
  };
  // The pectoral and blade end on the humerus. Their support stays
  // the same with another wrist angle or another mark on the arm.
  // ESTIMATE: round the cap through the height of the humeral head.
  // At full breadth use the deltoid station's offset and depth ratio.
  const reach = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(pit.point, head));
  const arm: Point[][] = Array.from({ length: cap + 1 }, (_, j) => {
    if (!radius) return [];
    const y = low + j * pitch;
    const down = Math.max(0, base - y);
    const t = Math.min(1, down / (1.1 * radius));
    const width = radius * Math.sqrt(t * (2 - t));
    const along = humerus![1] < 0 ? Math.min(reach, Math.max(0, (y - head[1]) / humerus![1])) : 0;
    const x = head[0] + along * humerus![0];
    const z = head[2] + along * humerus![2] - 0.15 * radius;
    if (width === 0) return [[x, y, z] as Point];
    return CAP.map(([out, ahead]): Point => [x + width * out, y, z + 1.24 * width * ahead]);
  });
  // Without a tape read the exposed arm only. The buried root supplies no support.
  if (!radius) for (let i = 0; i < rows.length; ++i) rows[i]!.forEach((point, k, row) => {
    for (const other of [row[(k + 1) % row.length]!, ...(i > 0 ? [rows[i - 1]![k]!] : [])])
      cross(point, other, cap, (level, met) => {
        if (seam(met) >= 0 || AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(met, head), bone!) >= 0) arm[level]!.push(met);
      });
  });
  const taut: readonly (readonly Course[])[] = cutWall(columns.map((column) => column.map(({ ribs }) => ribs)), cap)
    .map((ribs, j) => SIGNS.map((sign) => hullOf(courseOf(ribs, sign), courseOf(arm[j]!, sign))));

  /** What two neighbouring level cuts tell, in proportion to the height between them. */
  const between = (height: number, read: (level: number) => number): number => {
    const at: number = Math.max(0, Math.min(levels, (height - low) / pitch));
    const lower: number = Math.min(levels - 1, Math.floor(at));
    const one: number = read(lower);
    return at === lower ? one : one + (read(lower + 1) - one) * (at - lower);
  };
  // Only the trunk asks how it ends under the arm.
  const sunk: (readonly Course[])[] = [];
  const under = (level: number): readonly Course[] => {
    // The oblique seam meets the pectoral and the blade at different
    // bearings. Measure it on each face before the trunk dives.
    sunk[level] ??= taut[level]!.map((course, i) => sinkCourse(course, (out, depth) =>
      dive(seam([out, low + level * pitch, head[2] + SIGNS[i]! * depth])), half));
    return sunk[level]!;
  };
  return {
    head, base, seam, dive, ridge,
    // The isolated trunk does not need the arm's fitted depth samples.
    get crest() {
      const first = shoulder?.depths?.[0];
      return first && first[0] === base ? first[1] : head[2];
    },
    // Mirrored arms can share a hull despite a small difference in their
    // bones. The seat still needs the precise tape of the arm it moves.
    plane: (arm, height) => arm === joints && height === axillaHeight
      ? pit : HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints: arm }, { axillaHeight: height }),
    taut: ([out, height], sign) => height >= base ? 0 : between(height, (level) => depthAt(taut[level]![SIGNS.indexOf(sign)]!, out)),
    over: (wall) => {
      const cuts = cutWall(wall, levels);
      const read: ReturnType<typeof prepareHumanShoulderCut>[] = [];
      return ([out, height], sign) => between(height, (level) => {
        read[level] ??= prepareHumanShoulderCut(cuts[level]!, head[2], STEEP);
        const depth = read[level];
        return depth(out, sign);
      });
    },
    way: ([x, y, z], [out, , ahead]) => {
      if (y >= base) return 0;
      // A taper passes inside one cut and outside its neighbour. Clipping
      // the two trips to zero separately would lift even the breastbone.
      const at = Math.max(0, (y - low) / pitch);
      const level = Math.min(cap - 1, Math.floor(at));
      const lower = under(level);
      const upper = under(level + 1);
      const depth = z - head[2];
      // Start on the face the ray points toward. Its first crossing
      // bounds the search on the opposite face of the same panel.
      const first = ahead < 0 ? 1 : 0;
      const second = 1 - first;
      const start = first ? -depth : depth;
      const slope = first ? -ahead : ahead;
      const nearest = meetCourse(lower[first]!, upper[first]!, at - level, x, start, out, slope);
      return nearest > 0
        ? Math.min(nearest, meetCourse(lower[second]!, upper[second]!, at - level, x, -start, out, -slope, nearest))
        : 0;
    },
    // The deltoid ends below an inclined ridge. Smoothstep has maximum
    // slope 1.5, so this release is no steeper than the round cap.
    // The shoulder cannot pull the measured breastbone or spine. Carry
    // the pull out from that line over the breadth of the neck beside it.
    // Ease the lower axillary fold up toward the humeral head so the
    // taut wall arches out of the hollow rather than saturating at the
    // bottom edge of the arm and forming an overhanging horizontal shelf.
    weight: (point, above) => {
      const floor = Math.max(low, axillaHeight - half / 4);
      const ceil = Math.min(head[1] - 0.2 * half, axillaHeight + 0.9 * half);
      return (high > base ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1.5 * fall, base - point[1]) : ridge(point))
        * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, shoulder?.half ?? half, point[0])
        * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, Math.max(1e-6, ceil - floor), point[1] - floor)
        * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, above === undefined ? 1.1 * half : half, above ?? AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(pit.point, point), pit.normal));
    },
  };
}

export namespace tautHumanShoulder {
  export type IBody = Partial<Pick<IAutoMovieHumanBodyMeasures,
    "axillaHeight" | "acromialHeight" | "biacromialBreadth" | "sideNeckPointHeight" | "axillaryArmCircumference">>;

  /** Mean radius of the measured arm in the armpit, independent of how its skin is sampled. */
  export function radius({ axillaryArmCircumference }: IBody): number | undefined {
    return axillaryArmCircumference && axillaryArmCircumference > 0 ? axillaryArmCircumference / (2 * Math.PI) : undefined;
  }

  export interface ITaut {
    /** Joint of the shoulder, from which the depths count. */
    readonly head: Point;
    /** Highest cut at which the deltoid can support the trunk. */
    readonly base: number;
    /** Forward coordinate of the acromion at the top of the arm. */
    readonly crest: number;
    /** Axillary tape of the arm to seat, reusing the hull's measurement in the same frame. */
    plane(joints: Readonly<Record<string, Point>>, axillaHeight: number): IHumanMeasurePlane;
    /** Depth of the taut skin before or behind a point, in millimetres to the front (1) or the back (-1). */
    taut(point: Point, sign: Sign): number;
    /** Read the same depth on a wall of upright columns, such as the trunk with its breasts. */
    over(columns: readonly (readonly Point[])[]): (point: Point, sign: Sign) => number;
    /** Way along a unit ray from a point of the ribs to where the trunk ends under the taut skin, or 0 where it stands there already. */
    way(point: Point, ray: Point): number;
    /** Way outwards past the seam, in millimetres. */
    seam(point: Point): number;
    /** Share of the join below the acromion, also used where the arm dives into the trunk. */
    ridge(point: Point): number;
    /** Share of the taut skin at a point. The arm already knows its distance above the axillary tape. */
    weight(point: Point, above?: number): number;
    /** How far a part lies under the taut skin past the seam at which the other one takes it over. */
    dive(past: number): number;
  }
}

const SIGNS: readonly [1, -1] = [1, -1];
/** The outer half of the deltoid, from behind to the front. */
const CAP = Array.from({ length: 19 }, (_, i) => {
  const angle = (i - 9) * Math.PI / 18;
  return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)] as const;
});
/** Own: way between two level cuts, in millimetres, under that between two sketches. */
const LEVEL: number = 5;
/** ESTIMATE: the seam lies this share of the arm's radius before the joint, where the deltoid begins. */
const SEAM: number = 0.25;
/** ESTIMATE: a part bends under the seam with this share of the arm's radius, so it is deeper than the join after some 20 mm on an adult. */
const DIVE: number = 1 / 3;
/** A course falls this steeply past its last point. */
const STEEP: number = 2;
/** Own: way between two points of the course that dives under the arm, in millimetres. Between them it is straight, within 0.1 mm of the parabola. */
const CHORD: number = 3;

/** The trunk up to where it stands out farthest, and from there the upper hull of the trunk and the arm. */
function hullOf(trunk: Course, arm: Course): Course {
  if (trunk.length === 0) return [];
  const peak: number = trunk.reduce((far, [, depth], i) => (depth > trunk[far]![1] ? i : far), 0);
  const start: number = trunk[peak]![0];
  const hull: (readonly [number, number])[] = [];
  for (const one of [...trunk.slice(peak), ...arm.filter(([out]) => out > start)].sort(([a], [b]) => a - b)) {
    if (hull.length && one[0] === hull.at(-1)![0]) {
      if (one[1] <= hull.at(-1)![1]) continue;
      hull.pop();
    }
    while (hull.length > 1) {
      const [a, b] = [hull.at(-2)!, hull.at(-1)!];
      if ((b[1] - a[1]) * (one[0] - a[0]) > (one[1] - a[1]) * (b[0] - a[0])) break;
      hull.pop();
    }
    hull.push(one);
  }
  return [...trunk.slice(0, peak), ...hull];
}

/** The taut skin up to the seam, and the way of the trunk under the arm past it. */
function sinkCourse(course: Course, dive: (out: number, depth: number) => number, half: number): Course {
  if (course.length === 0) return course;
  // A turning course can cross the plane again. Keep the prefix
  // before its first crossing and follow the remaining spans in order.
  const sunk: (readonly [number, number])[] = [];
  for (const point of course) {
    if (dive(...point) > 0) break;
    sunk.push(point);
  }
  const from: number = sunk.at(-1)?.[0] ?? course[0]![0];
  let next = sunk.length;
  for (let i = 1;; ++i) {
    const out: number = from + CHORD * i;
    while (next < course.length && course[next]![0] <= out) ++next;
    const support = onSpan(course, next, out);
    const depth: number = support - dive(out, support);
    sunk.push([out, depth]);
    if (depth < -half) return sunk;
  }
}

/**
 * Distance to the skin along a ray directed away from the median.
 * Between two cuts the depth is linear until either cut reaches its
 * next corner. Walk the two lists together, visiting each corner once.
 */
function meetCourse(
  lower: Course, upper: Course, share: number, out: number, depth: number, aside: number, up: number, limit: number = Infinity,
): number {
  if (!lower.length || !upper.length) return 0;
  // Locate the ray's origin on both cuts. Only corners beyond
  // this point can bound a crossing along the outward ray.
  let i = after(lower, out);
  let j = after(upper, out);
  const at = (x: number): number => {
    const from = onSpan(lower, i, x);
    return from + share * (onSpan(upper, j, x) - from);
  };
  let gap: number = at(out) - depth;
  if (gap <= 0) return 0;
  if (aside < 1e-9) return up > 0 ? gap / up : Infinity;
  let far: number = 0;
  while (i < lower.length || j < upper.length) {
    const to = Math.min(lower[i]?.[0] ?? Infinity, upper[j]?.[0] ?? Infinity);
    while (i < lower.length && lower[i]![0] <= to) ++i;
    while (j < upper.length && upper[j]![0] <= to) ++j;
    const way: number = (to - out) / aside;
    const next: number = at(to) - depth - way * up;
    if (next <= 0) return far + (way - far) * gap / (gap - next);
    // The other face already stops the ray. A positive gap at
    // both ends rules out an earlier crossing on this linear span.
    if (way >= limit) return Infinity;
    far = way;
    gap = next;
  }
  const closing: number = STEEP * aside + up;
  return closing > 0 ? far + gap / closing : Infinity;
}

function depthAt(course: Course, out: number): number {
  if (course.length === 0) return 0;
  return onSpan(course, after(course, out), out);
}

/** First corner strictly beyond the query, including every tie on its left. */
function after(course: Course, out: number): number {
  if (out >= course[course.length - 1]![0]) return course.length;
  let low = 0;
  let high = course.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (course[mid]![0] <= out) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Depth just before corner i, continuing the end slope past the last corner. */
function onSpan(course: Course, i: number, out: number): number {
  if (!i) return course[0]![1];
  if (i === course.length) {
    const [last, end] = course[i - 1]!;
    return end - STEEP * (out - last);
  }
  const [[a, from], [b, to]] = [course[i - 1]!, course[i]!];
  return from + (to - from) * (out - a) / (b - a);
}
