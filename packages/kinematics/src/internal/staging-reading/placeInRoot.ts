import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";

/** Where a frame that is fixed in a link lies in the root link, at some values of the rig. */
export function placeInRoot(
  rig: IAutoMovieResolvedRig,
  body: number,
  values: Float64Array,
  { link, transform }: IAutoMovieResolvedRig.IFixed,
): IAutoMovieRigidTransform {
  const answer: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = AutoMovieKinematicsTreeSweep.sweep(
    {
      rig,
      pose: {
        body,
        root: AutoMovieGeometryRigReadingOperations.IDENTITY,
        values,
        velocity: null,
        rates: null,
      },
      want: { links: Int32Array.of(link) },
    },
  );
  if (!answer.success)
    throw new Error("The frames of an admitted rig need nothing that it may leave out.");
  const [x, y, z, qx, qy, qz, qw] = answer.value.frames.subarray(
    7 * link,
    7 * link + 7,
  ) as unknown as readonly [number, number, number, number, number, number, number];
  return AutoMovieGeometryRigidTransform.prepareCompose({
    position: { x, y, z },
    rotation: { x: qx, y: qy, z: qz, w: qw },
  })(transform);
}
