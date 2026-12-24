import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerMotion,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { PHYSICS_FORM } from "./PHYSICS_FORM";

export async function runPhysicsCommand(
  root: string,
  args: readonly string[],
): Promise<
  IAutoMovieResult<
    string,
    IAutoMovieCompilerMotion.IFinding | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >
> {
  const [file, destination, limit, ...extra]: readonly string[] = args;
  if (!file || !destination || extra.length !== 0)
    throw new Error(
      `Usage: automovie ${PHYSICS_FORM}`,
    );
  // Argv carries the byte budget as decimal digits only.
  if (
    limit !== undefined &&
    (!/^[1-9]\d*$/u.test(limit) || Number(limit) > Number.MAX_SAFE_INTEGER)
  )
    throw new Error(
      `Physics maximum-bytes "${limit}" must be a whole number from 1 to ${Number.MAX_SAFE_INTEGER}`,
    );
  return AutoMovieHostPhysics.run(root, {
    file,
    destination,
    ...(limit === undefined ? {} : { maximumBytes: Number(limit) }),
  });
}
