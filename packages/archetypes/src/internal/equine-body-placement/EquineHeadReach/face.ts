import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IBars } from "./IBars";
import type { ITurn } from "./ITurn";
import { toBody } from "./toBody";
import { axis } from "./axis";
import { toModel } from "./toModel";
import { DEGREES } from "./DEGREES";

/**
 * Turn the neck about the vertical so the head faces a target, keeping both
 * bars' elevations.
 * Parameter bars: The current bars.
 * Parameter target: The target, model space.
 * Returns: The neck's yaw, which the head shares.
 */
export function face(bars: IBars, target: IAutoMovieVector3): ITurn {
  const local: IAutoMovieVector3 = toBody(
    bars,
    AutoMovieEngineVector3.subtract(target, bars.root),
  );
  const current: IAutoMovieVector3 = toBody(bars, axis(bars.neck));
  const yaw: number =
    Math.atan2(local.x, local.z) - Math.atan2(current.x, current.z);
  const turn: IAutoMovieQuaternion = toModel(
    bars,
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      yaw * DEGREES,
    ),
  );
  return { neck: turn, head: turn };
}
