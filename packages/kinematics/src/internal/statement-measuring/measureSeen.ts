import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import { addVolume } from "../motion-measuring/addVolume";
import { relativePlacement } from "../motion-measuring/relativePlacement";
import { addWarnings } from "../staged-answers/addWarnings";
import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { IMovedFrame } from "./IMovedFrame";
import type { StatementAsk } from "./StatementAsk";
import { moveFrameColumns } from "./moveFrameColumns";
import { refuseMeasured } from "./refuseMeasured";
import { relativeTwists } from "./relativeTwists";

/**
 * Read each part once at the supplied pose. The geometric variation is in
 * base axes about that part's origin. Contract it with every relative twist,
 * including the prescribed drift, without displacing either frame.
 */
export function measureSeen(
  scene: IMeasuringScene,
  { base, parts, unit, asked, tolerance }: Extract<StatementAsk, { readonly type: "seen" }>,
  statement: number,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const from = moveFrameColumns(scene, base);
  if (!from.success) return from;
  const change = new Float64Array(scene.width + 1);
  const sources: IAutoMovieStagingResult<IMovedFrame>[] = [from];
  const { x, y, z, w } = from.value.at.rotation;
  const back = Float64Array.of(-x, -y, -z, w);
  let total: readonly [number, number] = [0, 0];
  let drifts = from.value.drifts;
  for (const { frame, read } of parts) {
    const to = moveFrameColumns(scene, frame);
    if (!to.success) return addWarnings<readonly IComparedRow[]>(to, sources);
    sources.push(to);
    drifts &&= to.value.drifts;
    const at = relativePlacement(from.value.at, to.value.at);
    let result: readonly [number, number] | undefined;
    let gradient: Float64Array | undefined;
    relativeTwists(from.value, to.value, back, at.apart, (column, vx, vy, vz, wx, wy, wz) => {
      if (column === scene.width && !drifts) return;
      // A volume is unchanged by translation along the plane or yaw.
      // The projected outline is unchanged by translation along the normal.
      if (unit === "m3" ? vy === 0 && wx === 0 && wz === 0
        : vx === 0 && vz === 0 && wx === 0 && wy === 0 && wz === 0) return;
      if (!gradient) {
        gradient = new Float64Array(6);
        result = read(at, gradient);
      }
      change[column] = change[column]! +
        (gradient[0]! * vx + gradient[1]! * vy + gradient[2]! * vz +
          gradient[3]! * wx + gradient[4]! * wy + gradient[5]! * wz);
    });
    const limits = result ?? read(at);
    total = unit === "m3" ? addVolume(total, limits) : limits;
  }
  // Overflow in projection or summation cannot decide a geometric goal.
  if (total[0] <= total[1] && total[1] < Infinity &&
    !change.some(AutoMovieGeometryMath.overflowsBinary64)) {
    return addWarnings<readonly IComparedRow[]>({
      success: true,
      value: [{
        part: null, pair: -1, value: AutoMovieGeometryMath.midpoint(...total), unit, asked, tolerance, change, drifts,
        ...(total[0] === total[1] ? {} : { volume: total }),
      }],
    }, sources);
  }
  return addWarnings<readonly IComparedRow[]>(refuseMeasured(
    statement, "undecided", "A representable geometric measurement and its changes",
    "The clipped area or volume does not give a representable row at this pose.",
    "Use a local frame and a scale that preserve the dimensions at the cut.",
  ), sources);
}
