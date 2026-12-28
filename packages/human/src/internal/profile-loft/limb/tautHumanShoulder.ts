import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { readHumanJoint } from "../readHumanJoint";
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
 * @param rows The drawn rows of a left arm, from its root to the hand.
 * @param half Mean radius of the arm where it joins the trunk.
 * @returns Nothing for a person whose heights do not tell where the armpit lies.
 */
export function tautHumanShoulder(
  { columns, bust }: Pick<readHumanShoulderWall.IWall, "columns" | "bust">, rows: IHumanSkinSketch["rows"], joints: Readonly<Record<string, Point>>,
  { axillaHeight, acromialHeight }: tautHumanShoulder.IBody, half: number | undefined,
): tautHumanShoulder.ITaut | undefined {
  if (!half || half <= 0 || axillaHeight === undefined || acromialHeight === undefined || acromialHeight <= axillaHeight) return undefined;
  const [clavicle, head, elbow] = (["leftShoulder", "leftUpperArm", "leftLowerArm"] as const).map((name) => readHumanJoint(joints, name)) as [Point, Point, Point];
  const [bone, humerus] = [V.sub(head, clavicle), V.sub(elbow, head)].map((way) => V.unit(way));
  const across = bone && humerus && V.unit(V.add(bone, humerus));
  if (!across) return undefined;
  const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, { axillaHeight });
  // The tape over the bust stays as it is.
  const low: number = Math.min(bust, axillaHeight - half / 4);
  const levels: number = Math.max(1, Math.ceil((acromialHeight - low) / LEVEL));
  const pitch: number = (acromialHeight - low) / levels;
  const seam = (point: Point): number => V.dot(V.sub(point, head), across) + SEAM * half;
  const dive = (past: number): number => (past <= 0 ? 0 : past * past / (2 * DIVE * half));

  /** Tell each level that an edge passes. */
  const cross = (from: Point, to: Point, met: (level: number, point: Point) => void): void => {
    const [under, over] = from[1] < to[1] ? [from, to] : [to, from];
    for (let j = Math.max(0, Math.floor((under[1] - low) / pitch) + 1); j <= levels && low + j * pitch <= over[1]; ++j)
      met(j, V.add(under, V.scale(V.sub(over, under), (low + j * pitch - under[1]) / (over[1] - under[1]))));
  };
  /** Where each column of a wall passes the levels first, from below. */
  const cutWall = (wall: readonly (readonly Point[])[]): Point[][] => {
    const cuts: Point[][] = Array.from({ length: levels + 1 }, () => []);
    for (const column of wall) {
      let next: number = 0;
      for (let i = 1; i < column.length; ++i) cross(column[i - 1]!, column[i]!, (level, point) => {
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
  // Every point of the arm past the seam belongs to the deltoid or upper arm; points before it are the buried root inside the trunk.
  const arm: Point[][] = Array.from({ length: levels + 1 }, () => []);
  for (let i = 0; i < rows.length; ++i) rows[i]!.forEach((point, k, row) => {
    for (const other of [row[(k + 1) % row.length]!, ...(i > 0 ? [rows[i - 1]![k]!] : [])])
      cross(point, other, (level, met) => {
        if (seam(met) >= 0 || V.dot(V.sub(met, head), bone!) >= 0) arm[level]!.push(met);
      });
  });
  const taut: readonly (readonly Course[])[] = cutWall(columns.map((column) => column.map(({ ribs }) => ribs)))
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
    head, seam, dive,
    taut: ([out, height], sign) => between(height, (level) => depthAt(taut[level]![SIGNS.indexOf(sign)]!, out)),
    over: (wall) => {
      const skin = cutWall(wall).map((cut) => SIGNS.map((sign) =>
        cut.map(([x, , z]): readonly [number, number] => [x, sign * (z - head[2])]),
      ));
      return ([out, height], sign) => between(height, (level) => wallDepthAt(skin[level]![SIGNS.indexOf(sign)]!, out));
    },
    way: ([x, y, z], [out, , ahead]) => between(y, (level) => Math.min(...SIGNS.map((sign, i) =>
      meetCourse(under(level)[i]!, [x, sign * (z - head[2])], [out, sign * ahead])))),
    weight: (point) => U.smoothstepBetween(0, RIDGE, acromialHeight - point[1])
      * U.smoothstepBetween(0, axillaHeight - low, point[1] - low)
      * U.smoothstepBetween(0, half, V.dot(V.sub(pit.point, point), pit.normal)),
  };
}

export namespace tautHumanShoulder {
  export type IBody = Partial<Pick<IAutoMovieHumanBodyMeasures, "axillaHeight" | "acromialHeight">>;

  export interface ITaut {
    /** Joint of the shoulder, from which the depths count. */
    readonly head: Point;
    /** Depth of the taut skin before or behind a point, in millimetres to the front (1) or the back (-1). */
    taut(point: Point, sign: Sign): number;
    /** Read the same depth on a wall of upright columns, such as the trunk with its breasts. */
    over(columns: readonly (readonly Point[])[]): (point: Point, sign: Sign) => number;
    /** Way along a unit ray from a point of the ribs to where the trunk ends under the taut skin, or 0 where it stands there already. */
    way(point: Point, ray: Point): number;
    /** Way outwards past the seam, in millimetres. */
    seam(point: Point): number;
    /** Share of the taut skin at a point. It ends at the ridge of the shoulder, at the tape in the armpit and at the tape over the bust. */
    weight(point: Point): number;
    /** How far a part lies under the taut skin past the seam at which the other one takes it over. */
    dive(past: number): number;
  }
}

const SIGNS: readonly [1, -1] = [1, -1];
/** Own: way between two level cuts, in millimetres, under that between two sketches. */
const LEVEL: number = 5;
/** ESTIMATE: the ridge over the acromion keeps its round over this height in millimetres. The skin behind it lies 5 mm lower 20 mm away. */
const RIDGE: number = 6;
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

/** Way along a unit ray, which never leads towards the median, from a point under a course to the course. */
function meetCourse(course: Course, [out, depth]: readonly [number, number], [aside, up]: readonly [number, number]): number {
  if (course.length === 0) return 0;
  let gap: number = depthAt(course, out) - depth;
  if (gap <= 0) return 0;
  if (aside < 1e-9) return up > 0 ? gap / up : Infinity;
  let far: number = 0;
  for (const [to, end] of course) {
    if (to <= out) continue;
    const way: number = (to - out) / aside;
    const next: number = end - depth - way * up;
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
  const [[first, start], [last, end]] = [course[0]!, course.at(-1)!];
  if (out <= first) return start;
  if (out >= last) return end - STEEP * (out - last);
  let i: number = 1;
  while (course[i]![0] < out) ++i;
  const [[a, from], [b, to]] = [course[i - 1]!, course[i]!];
  return from + (to - from) * (out - a) / (b - a);
}
