import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipPose } from "./IClipPose";

/** Place the links of the rig in the frame of the map's place, seven numbers for each. */
export function sweepClipPose(
  rig: IAutoMovieResolvedRig,
  { root, values }: IClipPose,
  links?: Int32Array,
): Float64Array {
  const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = AutoMovieKinematicsTreeSweep.sweep(
    {
      rig,
      want: links === undefined ? {} : { links },
      pose: {
        body: 0,
        root: { position: vectorAt(root, 0), rotation: quaternionAt(root, 3) },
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
