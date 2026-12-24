import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";

/**
 * Prepare the tilt between two states along the shorter arc.
 *
 * An end without a tilt is level. Two such ends give a record without one.
 */
export function prepareFormationTiltBlend(
  from: IAutoMovieQuaternion | undefined,
  to: IAutoMovieQuaternion | undefined,
): (u: number) => { tilt?: IAutoMovieQuaternion } {
  if (from === undefined && to === undefined)
    return (): { tilt?: IAutoMovieQuaternion } => ({});
  const blend: (u: number) => IAutoMovieQuaternion =
    AutoMovieGeometryQuaternion.prepareSlerp(
      from ?? AutoMovieGeometryQuaternion.identity(),
      to ?? AutoMovieGeometryQuaternion.identity(),
    );
  return (u: number): { tilt?: IAutoMovieQuaternion } => ({ tilt: blend(u) });
}
