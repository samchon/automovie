import { AutoMovieGeometryIllinois, AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { readHumanJoint } from "../readHumanJoint";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { faceHumanSkins } from "./faceHumanSkins";
import { humanBodySketchScale } from "./humanBodySketchScale";

type Point = AutoMovieVector3Tuple;
type Rows = IHumanSkinSketch["rows"];
type Skin = Pick<IHumanLimbTube, "placeOf" | "over">;

/**
 * Lay the root of an arm on the actual trunk before lofting. Each arm arrives as a left one, in its own joint frame.
 *
 * First `approach` lays the skin near the trunk against it. Then `span` carries the skin over the hollow that is left between both.
 */
export function seatHumanShoulder(
  rows: Rows, trunk: Skin, joints: Readonly<Record<string, Point>>, body: seatHumanShoulder.IBody, half: number | undefined,
): Rows {
  return seatHumanShoulder.span(
    seatHumanShoulder.approach(rows, trunk, joints, body, half), trunk, joints, body, half,
  );
}

export namespace seatHumanShoulder {
  export type IBody = Partial<Pick<IAutoMovieHumanBodyMeasures, "axillaHeight" | "acromialHeight" | "stature">>;

  /**
   * Lay the front and back roots of a deltoid against the trunk. Its measured ridge,
   * axillary plane, free arm and the opposing faces of the armpit stay independent.
   *
   * ESTIMATE: the deltoid originates on the outer third of the clavicle. Use
   * that length up to the radius of the arm as the reach of the transition.
   */
  export function approach(
    rows: Rows, trunk: Skin, joints: Readonly<Record<string, Point>>, body: IBody, half: number | undefined,
  ): Rows {
    const root = rootOf(joints, body, half);
    if (!root) return rows;
    const { collar, rise, top } = root;
    return rows.map((row, i) => row.map((point, k) => {
      const at = root.read(rows, i, k);
      if (!at) return point;
      const high = top - point[1];
      const low = rise(point);
      // The reciprocal norm stays inside every limit and has one
      // derivative where two limits cross. The minimum only rescales
      // the calculation so none of its four arguments exceeds one.
      const unit = Math.min(half!, collar, high, low);
      const width = unit / M.hypot(unit / half!, unit / collar, unit / high, unit / low);
      return meet(point, at.normal, trunk, width, at.share);
    }));
  }

  /**
   * Carry the skin of the front and the back from the trunk over to the deltoid as a taut one.
   *
   * Under the skin of either armpit fold a muscle runs from the trunk to the humerus: the pectoralis major in front, the latissimus and the
   * teres major behind. The arm's own section knows of neither, so between the trunk and the deltoid it leaves a groove down to the armpit.
   * Seen along each column of the arm, the skin lies on the upper hull of the trunk and the arm. Up to the joint the arm takes its depth
   * from the trunk alone, so nothing of its root stands before the chest. Only the depth moves. The ridge over the acromion, the sides, and
   * the axillary tape with everything below it stay.
   */
  export function span(
    rows: Rows, trunk: Skin, joints: Readonly<Record<string, Point>>, body: IBody, half: number | undefined,
  ): Rows {
    const root = rootOf(joints, body, half);
    if (!root) return rows;
    const { head } = root;
    const elbow = readHumanJoint(joints, "leftLowerArm");
    const [bone, humerus] = [V.sub(head, readHumanJoint(joints, "leftShoulder")), V.sub(elbow, head)].map((way) => V.unit(way));
    const across = bone && humerus && V.unit(V.add(bone, humerus));
    if (!across) return rows;
    const middles = rows.map((row) => V.scale(row.reduce((sum, point) => V.add(sum, point)), 1 / row.length));
    const joint = middles.findIndex((middle) => V.dot(V.sub(middle, head), across) >= 0);
    if (joint < 0) return rows;
    const next: Point[][] = rows.map((row) => [...row]);
    for (let k = 0; k < rows[0]!.length; ++k) {
      const reads = rows.map((_, i) => root.read(rows, i, k));
      const end = reads.reduce((far, at, i) => (at ? i : far), -1);
      if (end < 0) continue;
      for (const sign of [1, -1] as const) {
        // Taut skin needs the deltoid at its other end. On the inner side of the arm the rows farther out face the ribs and stay, so those
        // nearer to the trunk stay as well. Moved alone they would leave the next row by the depth of the chest.
        const facing: number[] = new Array<number>(rows.length).fill(0);
        for (let i = end, least = 1; i >= 0; --i) {
          const at = reads[i];
          if (!at) continue;
          least = Math.min(least, U.smoothstepBetween(0, FACING, sign * at.normal[2]));
          facing[i] = least;
        }
        if (facing.every((one) => one === 0)) continue;
        const course: { readonly along: number; readonly own: number; readonly depth: number; readonly trunk: boolean }[] = [];
        let along = 0;
        for (let i = 0; i <= Math.min(end + 1, rows.length - 1); ++i) {
          const point = rows[i]![k]!;
          if (i) {
            const [x, y] = rows[i - 1]![k]!;
            along += M.hypot(point[0] - x, point[1] - y);
          }
          const own = sign * (point[2] - head[2]);
          const wall = depthOf(trunk, point, head[2], sign, half!);
          const under = wall === null ? -Infinity : wall - UNDER;
          const free = i < joint && wall !== null ? under : Math.max(own, under);
          // Beside the ridge and the tape the skin keeps part of its own depth. What cannot move back carries the skin beside it as well.
          const at = reads[i];
          const depth = at && own > free ? own + (free - own) * facing[i]! * at.share : free;
          course.push({ along, own, depth, trunk: free === under });
        }
        const hull = hullOf(course);
        const last = hull.filter((one) => one.trunk).at(-1);
        if (!last) continue;
        let edge = 0;
        course.forEach(({ along: at, own }, i) => {
          // The first row ends the arm inside the trunk and stays there, so the next ones leave it by degrees.
          const share = facing[i]! * (reads[i]?.share ?? 0) * U.smoothstepBetween(0, half!, at);
          while (edge + 2 < hull.length && hull[edge + 1]!.along < at) ++edge;
          if (share === 0 || hull.length < 2) return;
          const [low, high] = [hull[edge]!, hull[edge + 1]!];
          const taut = high.along > low.along
            ? low.depth + (high.depth - low.depth) * (at - low.along) / (high.along - low.along)
            : Math.max(low.depth, high.depth);
          // Farther in than its last contact with the trunk the arm is buried. It keeps its own depth there, and only what stands out goes back.
          const buried = U.smoothstepBetween(0, half!, last.along - at);
          const depth = taut + (Math.min(own, taut) - taut) * buried;
          const [x, y, z] = next[i]![k]!;
          next[i]![k] = [x, y, z + sign * share * (depth - own)];
        });
      }
    }
    return next;
  }

  /** The upper hull of a course, from its first place to its last. */
  function hullOf<T extends { readonly along: number; readonly depth: number }>(course: readonly T[]): T[] {
    const hull: T[] = [];
    for (const one of course) {
      while (hull.length > 1) {
        const [a, b] = [hull.at(-2)!, hull.at(-1)!];
        if ((b.depth - a.depth) * (one.along - a.along) > (one.depth - a.depth) * (b.along - a.along)) break;
        hull.pop();
      }
      hull.push(one);
    }
    return hull;
  }

  /** How far the trunk reaches to the front or the back straight before a point, from a depth inside it. `null` beside the trunk. */
  function depthOf(trunk: Skin, [x, y]: Point, middle: number, sign: 1 | -1, half: number): number | null {
    const over = (out: number): number => {
      const point: Point = [x, y, middle + sign * out];
      const place = trunk.placeOf(point);
      return place === null ? NaN : trunk.over(point, place);
    };
    if (!(over(0) < 0)) return null;
    let far = half;
    while (over(far) < 0) {
      far += half;
      if (far > FAR * half) return null;
    }
    return AutoMovieGeometryIllinois.root(over, far - half, far, STEP / 10, 40);
  }

  /** The root of a left arm: how much of a move each point may take, and the way out of the skin there. */
  function rootOf(joints: Readonly<Record<string, Point>>, { axillaHeight, acromialHeight, stature }: IBody, half: number | undefined) {
    if (!half || half <= 0 || axillaHeight === undefined || acromialHeight === undefined || acromialHeight <= axillaHeight)
      return undefined;
    const head = readHumanJoint(joints, "leftUpperArm");
    const collar = V.norm(V.sub(head, readHumanJoint(joints, "leftShoulder"))) / 3;
    if (collar <= 0) return undefined;
    const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, { axillaHeight });
    const { step } = humanBodySketchScale(stature);
    const rise = (p: Point): number => V.dot(V.sub(pit.point, p), pit.normal);
    const read = (rows: Rows, i: number, k: number): { readonly share: number; readonly normal: Point } | undefined => {
      if (!i || i === rows.length - 1) return undefined;
      const [before, row, after] = [rows[i - 1]!, rows[i]!, rows[i + 1]!];
      const point = row[k]!;
      const high = acromialHeight - point[1];
      const free = rise(point) - step;
      if (high <= 0 || free <= 0) return undefined;
      const left = (k + row.length - 1) % row.length;
      const right = (k + 1) % row.length;
      // Keep one physical interval above the tape free of displacement
      // even on a refined grid. A tilted or unusually long cell may
      // reach it sooner on either diagonal. At its first touch both
      // the displacement and its derivative must have vanished.
      let share = U.smoothstepBetween(0, step, high) * U.smoothstepBetween(0, step, free);
      for (const neighbour of [
        before[left]!, before[k]!, before[right]!, row[left]!, row[right]!,
        after[left]!, after[k]!, after[right]!,
      ]) {
        const height = rise(neighbour);
        if (height <= 0) return undefined;
        // An edge no longer than one step has no effect on the weight.
        if (height < free) share *= U.smoothstepBetween(0, free, height);
      }
      const normal = V.unit(V.cross(V.sub(after[k]!, before[k]!), V.sub(row[right]!, row[left]!)));
      return normal ? { share, normal } : undefined;
    };
    return { head, collar, rise, read, top: acromialHeight };
  }


  /**
   * F is the signed radial gap in the trunk's own section. At F = 0 the
   * correction vanishes and its derivative removes the normal component
   * of either arm tangent. At the band ends both value and slope are
   * unchanged. Facing gates out perpendicular and opposing tangent planes.
   */
  export function meet(
    point: Point, normal: Point, trunk: Skin, width: number, share: number = 1,
  ): Point {
    const gap = (p: Point): number | null => {
      const place = trunk.placeOf(p);
      return place === null ? null : trunk.over(p, place);
    };
    const distance = gap(point);
    if (distance === null || distance === 0 || Math.abs(distance) >= width) return point;
    const gradient: Point = [0, 0, 0];
    for (const axis of [0, 1, 2] as const) {
      const step: Point = [0, 0, 0];
      step[axis] = STEP;
      const low = gap(V.sub(point, step));
      const high = gap(V.add(point, step));
      if (low === null || high === null) return point;
      gradient[axis] = (high - low) / (2 * STEP);
    }
    const out = V.unit(gradient);
    if (!out) return point;
    const facing = faceHumanSkins(V.dot(normal, out));
    if (!facing) return point;
    const near = 1 - Math.abs(distance) / width;
    // The radial derivative of a signed distance along the section ray
    // is one, so |grad F| >= 1. The maximum of u(1-u)^2 is 4/27.
    // This bounds travel by the physical band independently of loft pitch.
    const shift = -distance * near * near * facing * share / Math.max(1, V.norm(gradient));
    return V.add(point, V.scale(out, shift));
  }
}

/** Half the interval for a centred derivative, one calliper division in millimetres. */
const STEP = 0.1;
/** ESTIMATE: millimetres by which the arm lies under the trunk where it runs on in it. The join passes from one to the other there. */
const UNDER = 2.5;
/** ESTIMATE: forward share of the way out of the skin from which on the front or the back moves whole. The sides of the arm have none. */
const FACING = 0.5;
/** The trunk is looked for up to this many radii of the arm before and behind the joint. */
const FAR = 8;
