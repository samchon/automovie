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
  { environment }: Pick<IAutoMovieCompilerRequest, "environment">,
  key: IDeclarationKey<"environment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  // Each question that names an environment compiles it, so both are asked of one that is compiled.
  const compiled = environment.compile(key);
  const world = compiled.value && environment.collisionWorld(compiled.value);
  const anchors = compiled.value && environment.anchors(compiled.value);
  const { errors, warnings } = queryFindings([
    ...(compiled.success ? [] : [compiled]),
    ...(world === null ? [] : [world]),
    ...(anchors === null ? [] : [anchors]),
  ]);
  return rigAnswer(
    environmentRig(
      key.id,
      world?.value ?? { key: "", anchored: [], movable: [] },
      anchors?.value ?? [],
    ),
    errors,
    warnings,
  );
}
