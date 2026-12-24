import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { environmentRig } from "./environmentRig";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of an environment. What cannot be read of it is not met. */
export function readEnvironmentRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"environment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const world = request.environment.collisionWorld(key);
  const anchors = request.environment.anchors(key);
  const { errors, warnings } = queryFindings([world, anchors]);
  return rigAnswer(
    environmentRig(
      key.id,
      world.value ?? { key: "", anchored: [], movable: [] },
      anchors.value ?? [],
    ),
    errors,
    warnings,
  );
}
