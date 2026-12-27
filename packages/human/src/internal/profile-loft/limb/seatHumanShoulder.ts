import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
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
 * Lay the front and back roots of a deltoid against the actual trunk before lofting.
 * Each arm arrives as a left one, in its own joint frame. Its measured ridge,
 * axillary plane, free arm and the opposing faces of the armpit stay independent.
 *
 * ESTIMATE: the deltoid originates on the outer third of the clavicle. Use
 * that length up to the radius of the arm as the reach of the transition.
 */
export function seatHumanShoulder(
  rows: Rows, trunk: Skin, joints: Readonly<Record<string, Point>>,
  { axillaHeight, acromialHeight, stature }: Partial<Pick<IAutoMovieHumanBodyMeasures, "axillaHeight" | "acromialHeight" | "stature">>,
  half: number | undefined,
): Rows {
  if (!half || axillaHeight === undefined || acromialHeight === undefined || acromialHeight <= axillaHeight)
    return rows;
  const head = readHumanJoint(joints, "leftUpperArm");
  const collar = V.norm(V.sub(head, readHumanJoint(joints, "leftShoulder"))) / 3;
  if (half <= 0 || collar <= 0) return rows;
  const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, { axillaHeight });
  const { step } = humanBodySketchScale(stature);
  const rise = (p: Point): number => V.dot(V.sub(pit.point, p), pit.normal);
  return rows.map((row, i) => {
    if (!i || i === rows.length - 1 || row.every((point) => rise(point) <= 0)) return row;
    const before = rows[i - 1]!;
    const after = rows[i + 1]!;
    return row.map((point, k) => {
      const high = acromialHeight - point[1];
      const low = rise(point);
      const free = low - step;
      if (high <= 0 || free <= 0) return point;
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
        if (height <= 0) return point;
        // An edge no longer than one step has no effect on the weight.
        if (height < free) share *= U.smoothstepBetween(0, free, height);
      }
      const normal = V.unit(V.cross(V.sub(after[k]!, before[k]!), V.sub(row[right]!, row[left]!)));
      if (!normal) return point;
      // The reciprocal norm stays inside every limit and has one
      // derivative where two limits cross. The minimum only rescales
      // the calculation so none of its four arguments exceeds one.
      const unit = Math.min(half, collar, high, low);
      const width = unit / M.hypot(unit / half, unit / collar, unit / high, unit / low);
      return seatHumanShoulder.meet(point, normal, trunk, width, share);
    });
  });
}

export namespace seatHumanShoulder {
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
