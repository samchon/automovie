import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { environmentRig } from "./environmentRig";
import { queryErrors } from "./queryErrors";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of an environment. What cannot be read of it is not met. */
export function readEnvironmentRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"environment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const world = request.environment.collisionWorld(key);
  const anchors = request.environment.anchors(key);
  return rigAnswer(
    environmentRig(
      key.id,
      world.value ?? { key: "", anchored: [], movable: [] },
      anchors.value ?? [],
    ),
    queryErrors([world, anchors]),
    [],
  );
}
