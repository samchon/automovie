import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";
import { joinMasses } from "./joinMasses";
import { sweepMasses } from "./sweepMasses";

/**
 * Tell where the common mass of some bodies is and how it moves.
 *
 * A pose without rates stands still. It refuses a body whose rig does not state all masses.
 *
 * @param bodies Numbers of bodies that the pose has.
 */
export function massAt(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  pose: IAutoMovieResolvedPose,
  bodies: Iterable<number>,
): IAutoMovieStagingResult<IMassState> {
  const own: readonly IAutoMovieResolvedPose.IBody[] = Array.from(
    bodies,
    (body) => pose.bodies.find((other) => other.body === body)!,
  );
  const swept: ReturnType<typeof sweepMasses> = sweepMasses(
    passes,
    staging,
    own,
  );
  return swept.success
    ? { success: true, value: joinMasses(swept.value, own) }
    : swept;
}
