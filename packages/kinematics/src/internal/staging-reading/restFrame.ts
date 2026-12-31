import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IReading } from "./IReading";

/** Where a link of a body lies in its root link at rest. The body is swept once. */
export function restFrame(
  { rigs, rests }: Pick<IReading, "rigs" | "rests">,
  body: number,
  link: number,
): IAutoMovieRigidTransform {
  const frames: Float64Array = rests.get(body) ?? sweep(rigs[body]!);
  rests.set(body, frames);
  const [x, y, z, qx, qy, qz, qw] = frames.subarray(7 * link, 7 * link + 7) as unknown as readonly [number, number, number, number, number, number, number];
  return { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };

  function sweep(rig: IAutoMovieResolvedRig): Float64Array {
    const values: Float64Array = Float64Array.from(
      rig.coordinates,
      ({ rest }): number => rest,
    );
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
        want: {},
      },
    );
    if (answer.success) return answer.value.frames;
    throw new Error(
      "The frames of an admitted rig need nothing that it may leave out.",
    );
  }
}
