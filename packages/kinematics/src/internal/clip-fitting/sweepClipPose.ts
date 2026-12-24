import type { IAutoMovieResolvedRig, IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IClipPose } from "./IClipPose";
import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";

/** Place the links of the rig in the frame of the map's place, seven numbers for each. */
export function sweepClipPose(rig: IAutoMovieResolvedRig, { root, values }: IClipPose): IAutoMovieStagingResult<Float64Array> {
  const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = AutoMovieKinematicsTreeSweep.sweep({
    rig, want: {},
    pose: { body: 0, root: { position: clipPlaceAt(root, 0), rotation: clipTurnAt(root, 3) }, values, velocity: null, rates: null },
  });
  return swept.success ? { success: true, value: swept.value.frames } : swept;
}
