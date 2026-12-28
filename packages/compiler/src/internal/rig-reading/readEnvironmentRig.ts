import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of an environment. What cannot be read of it is not met. */
export function readEnvironmentRig(
  { environment }: Pick<IAutoMovieCompilerRequest, "environment">,
  key: IDeclarationKey<"environment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  // Each question that names an environment compiles it, so both are asked of one that is compiled.
  const compiled = environment.compile(key);
  const world = compiled.value && environment.collisionWorld(compiled.value);
  const anchors = compiled.value && environment.anchors(compiled.value);
  const { errors, warnings } = queryFindings([
    compiled,
    ...(world === null ? [] : [world]),
    ...(anchors === null ? [] : [anchors]),
  ]);
  return rigAnswer(
    AutoMovieKinematicsRigMaking.environment(
      key.id,
      world?.value ?? { key: "", anchored: [], movable: [] },
      anchors?.value ?? [],
      compiled.value?.placements ?? [],
    ),
    errors,
    warnings,
  );
}
