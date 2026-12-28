import { AutoMovieGeometrySolidVector as V, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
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
 * arm alone the deltoid, and both have one position and one slope at the seam. Only the depth moves. The ridge over the acromion, the sides,
 * and the axillary tape with everything below it stay.
 *
 * @param columns The skin of the trunk as `shoulderHumanTrunk` runs it out to the arm.
 * @param half Mean radius of the arm where it joins the trunk.
 */
export function seatHumanShoulder(
  rows: Rows, skin: tautHumanShoulder.ITaut, columns: readonly (readonly Point[])[], joints: Readonly<Record<string, Point>>,
  body: seatHumanShoulder.IBody, half: number,
): Rows {
  const trunk = skin.over(columns);
  const read = rootOf(rows, joints, body as Required<seatHumanShoulder.IBody>);
  const next: Point[][] = rows.map((row) => [...row]);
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
        if (facing === 0) break;
        const point = rows[i]![k]!;
        const own = sign * (point[2] - skin.head[2]);
        const past = skin.seam(point);
        const out = own + skin.weight(point) * Math.max(0, skin.taut(point, sign) - own);
        const under = past < 0 ? trunk(point, sign) - Math.min(DEEP * half, skin.dive(-past)) : out;
        const depth = past < 0 ? Math.min(out, Math.max(under, KEPT * own)) : out;
        const [x, y, z] = next[i]![k]!;
        next[i]![k] = [x, y, z + sign * facing * at.share * (depth - own)];
      }
    }
  }
  return next;
}

export namespace seatHumanShoulder {
  export type IBody = tautHumanShoulder.IBody & Partial<Pick<IAutoMovieHumanBodyMeasures, "stature">>;
}

/** How much of a move each point of the root of a left arm may take, and the way out of the skin there. */
function rootOf(
  rows: Rows, joints: Readonly<Record<string, Point>>, { axillaHeight, acromialHeight, stature }: Required<seatHumanShoulder.IBody>,
): (i: number, k: number) => { readonly share: number; readonly normal: Point } | undefined {
  const pit = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, { axillaHeight });
  const { step } = humanBodySketchScale(stature);
  const rise = (p: Point): number => V.dot(V.sub(pit.point, p), pit.normal);
  return (i, k) => {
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
    let share = U.smoothstepBetween(0, RIDGE, high) * U.smoothstepBetween(0, step, free);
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
}

/** ESTIMATE: matches `tautHumanShoulder` ridge fade so trunk and arm release the acromial ridge over the same 6 mm height. */
const RIDGE = 6;
/** ESTIMATE: forward share of the way out of the skin from which on the front or the back moves whole. The sides of the arm have none. */
const FACING = 0.5;
/** Own: the root lies this share of the arm's radius under the trunk at most, over twice the width of their join. */
const DEEP = 0.5;
/** Own: where the trunk is thin the root keeps this share of its own depth, so its front and its back do not meet. */
const KEPT = 0.25;
