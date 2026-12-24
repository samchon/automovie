import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyCurves } from "./IBodyCurves";
import { placeRoot } from "./placeRoot";

/**
 * Place all links of a body at one second and side by the steps of the player, so that a
 * proof and a picture see the same places.
 *
 * @param rated Whether their velocities are computed too.
 * @param holder The links of the body that holds it, at the same second and side, or
 *   `null` in the world.
 */
export function placeBody(
  rig: IAutoMovieResolvedRig,
  curves: IBodyCurves,
  second: number,
  side: AutoMovieCompilerSide,
  rated: boolean,
  holder: AutoMovieKinematicsTreeSweep.ISweep | null,
): AutoMovieKinematicsTreeSweep.ISweep {
  const width: number = rig.coordinates.length;
  const values: Float64Array = new Float64Array(width + 7);
  const rates: Float64Array | null = rated ? new Float64Array(width + 7) : null;
  values.set(curves.still);
  const read = (curve: IAutoMovieStagedCurve, offset: number): void =>
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      values,
      rates,
      offset,
    );
  curves.coordinates.forEach((curve, index) => {
    if (curve) read(curve, index);
  });
  read(curves.place, width);
  read(curves.attitude, width + 3);
  const root = placeRoot(
    values,
    rates,
    width,
    width + 3,
    holder && { frames: holder.frames, velocities: holder.velocities, link: curves.link },
  );
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    want: { velocities: rated },
    pose: {
      body: curves.body,
      ...root,
      values: values.subarray(0, width),
      rates: rates && rates.subarray(0, width),
    },
  });
  if (!swept.success)
    throw new Error(swept.errors[0]?.reason ?? `The links of ${rig.rig.id} were not placed.`);
  return swept.value;
}
