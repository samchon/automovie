import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { readHumanJoint } from "../readHumanJoint";
import { lineHumanShoulder } from "./lineHumanShoulder";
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
  const [bone, humerus] = [V.sub(head, clavicle), V.sub(elbow, head)].map((way) => V.unit(way));
  const across = bone && humerus && V.unit(V.add(bone, humerus));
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
  const seam = (point: Point): number => V.dot(V.sub(point, head), across) + SEAM * half;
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
      met(j, V.add(under, V.scale(V.sub(over, under), (low + j * pitch - under[1]) / (over[1] - under[1]))));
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
  const courseOf = (points: readonly Point[], sign: Sign): Course => points.flatMap(([x, , z]) => {
    const depth = sign * (z - head[2]);
    return depth >= 0 && x >= 0 ? [[x, depth] as const] : [];
  }).sort(([a], [b]) => a - b);
  // The pectoral and blade end on the humerus. Their support stays
  // the same with another wrist angle or another mark on the arm.
  // ESTIMATE: round the cap through the height of the humeral head.
  // At full breadth use the deltoid station's offset and depth ratio.
  const reach = V.norm(V.sub(pit.point, head));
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
        if (seam(met) >= 0 || V.dot(V.sub(met, head), bone!) >= 0) arm[level]!.push(met);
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
    sunk[level] ??= taut[level]!.map((course) => sinkCourse(course, (out) => dive(seam([out, low + level * pitch, head[2]])), half));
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
      const skin = cutWall(wall, levels).map((cut) => SIGNS.map((sign) =>
        cut.map(([x, , z]): readonly [number, number] => [x, sign * (z - head[2])]),
      ));
      return ([out, height], sign) => between(height, (level) => wallDepthAt(skin[level]![SIGNS.indexOf(sign)]!, out));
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
      const front = meetCourse(lower[0]!, upper[0]!, at - level, x, depth, out, ahead);
      return front > 0 ? Math.min(front, meetCourse(lower[1]!, upper[1]!, at - level, x, -depth, out, -ahead)) : 0;
    },
    // The deltoid ends below an inclined ridge. Smoothstep has maximum
    // slope 1.5, so this release is no steeper than the round cap.
    // The shoulder cannot pull the measured breastbone or spine. Carry
    // the pull out from that line over the breadth of the neck beside it.
    weight: (point, above) => (high > base ? U.smoothstepBetween(0, 1.5 * fall, base - point[1]) : ridge(point))
      * U.smoothstepBetween(0, shoulder?.half ?? half, point[0])
      * U.smoothstepBetween(0, axillaHeight - low, point[1] - low)
      * U.smoothstepBetween(0, half, above ?? V.dot(V.sub(pit.point, point), pit.normal)),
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
  return [M.cos(angle), M.sin(angle)] as const;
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
function sinkCourse(course: Course, dive: (out: number) => number, half: number): Course {
  if (course.length === 0) return course;
  const sunk = course.filter(([out]) => dive(out) === 0) as (readonly [number, number])[];
  const from: number = sunk.at(-1)?.[0] ?? course[0]![0];
  for (let i = 1;; ++i) {
    const out: number = from + CHORD * i;
    const depth: number = depthAt(course, out) - dive(out);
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
  lower: Course, upper: Course, share: number, out: number, depth: number, aside: number, up: number,
): number {
  if (!lower.length || !upper.length) return 0;
  let i = 0;
  let j = 0;
  const at = (x: number): number => {
    while (i < lower.length && lower[i]![0] <= x) ++i;
    while (j < upper.length && upper[j]![0] <= x) ++j;
    const from = onSpan(lower, i, x);
    return from + share * (onSpan(upper, j, x) - from);
  };
  let gap: number = at(out) - depth;
  if (gap <= 0) return 0;
  if (aside < 1e-9) return up > 0 ? gap / up : Infinity;
  let far: number = 0;
  while (i < lower.length || j < upper.length) {
    const to = Math.min(lower[i]?.[0] ?? Infinity, upper[j]?.[0] ?? Infinity);
    const way: number = (to - out) / aside;
    const next: number = at(to) - depth - way * up;
    if (next <= 0) return far + (way - far) * gap / (gap - next);
    [far, gap] = [way, next];
  }
  const closing: number = STEEP * aside + up;
  return closing > 0 ? far + gap / closing : Infinity;
}

/**
 * Foremost depth of a connected perimeter polyline at `out`. Taking the maximum over all straddling segments preserves
 * overhangs such as the breast without folding them into a zig-zag, and monotone Hermite interpolation on ordered
 * spans matches the smooth cubic loft across 5-degree trunk columns.
 */
function wallDepthAt(wall: Course, out: number): number {
  if (wall.length === 0) return 0;
  let best: number = -Infinity;
  let far: readonly [number, number] = wall[0]!;
  let near: readonly [number, number] = wall[0]!;
  for (const point of wall) {
    if (point[0] > far[0] || (point[0] === far[0] && point[1] > far[1])) far = point;
    if (point[0] < near[0] || (point[0] === near[0] && point[1] > near[1])) near = point;
  }
  if (out >= far[0]) return far[1] - STEEP * (out - far[0]);
  if (out <= near[0]) return near[1];
  for (let i: number = 1; i < wall.length; ++i) {
    const [a, b] = [wall[i - 1]!, wall[i]!];
    const [ax, az] = a;
    const [bx, bz] = b;
    if ((ax < out && bx < out) || (ax > out && bx > out)) continue;
    if (ax === bx) {
      best = Math.max(best, az, bz);
      continue;
    }
    const dx: number = bx - ax;
    const t: number = (out - ax) / dx;
    const secant: number = (bz - az) / dx;
    const slope = (index: number): number => {
      const prev = wall[index - 1];
      const curr = wall[index]!;
      const next = wall[index + 1];
      if (!prev || !next) return secant;
      const d1: number = curr[0] - prev[0];
      const d2: number = next[0] - curr[0];
      if (d1 * dx <= 0 || d2 * dx <= 0) return secant;
      const s1: number = (curr[1] - prev[1]) / d1;
      const s2: number = (next[1] - curr[1]) / d2;
      if (s1 * s2 <= 0) return 0;
      const [h1, h2]: [number, number] = [Math.abs(d1), Math.abs(d2)];
      const [w1, w2]: [number, number] = [2 * h2 + h1, h2 + 2 * h1];
      return (w1 + w2) / (w1 / s1 + w2 / s2);
    };
    const [m0, m1]: [number, number] = [slope(i - 1), slope(i)];
    const t2: number = t * t;
    const t3: number = t2 * t;
    const depth: number = (2 * t3 - 3 * t2 + 1) * az
      + (t3 - 2 * t2 + t) * dx * m0
      + (-2 * t3 + 3 * t2) * bz
      + (t3 - t2) * dx * m1;
    best = Math.max(best, depth);
  }
  return best === -Infinity ? near[1] : best;
}

function depthAt(course: Course, out: number): number {
  if (course.length === 0) return 0;
  if (out >= course.at(-1)![0]) return onSpan(course, course.length, out);
  let i = 0;
  while (course[i]![0] <= out) ++i;
  return onSpan(course, i, out);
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
