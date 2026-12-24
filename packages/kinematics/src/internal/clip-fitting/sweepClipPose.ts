import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IClipPose } from "./IClipPose";
import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";

/** Place the links of the rig in the frame of the map's place, seven numbers for each. */
export function sweepClipPose(
  rig: IAutoMovieResolvedRig,
  { root, values }: IClipPose,
): Float64Array {
  const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = AutoMovieKinematicsTreeSweep.sweep(
    {
      rig,
      want: {},
      pose: {
        body: 0,
        root: { position: clipPlaceAt(root, 0), rotation: clipTurnAt(root, 3) },
        values,
        velocity: null,
        rates: null,
      },
    },
  );
  if (!swept.success)
    throw new Error(`The links of ${rig.rig.id} were not placed: ${swept.errors[0]!.reason}`);
  return swept.value.frames;
}
