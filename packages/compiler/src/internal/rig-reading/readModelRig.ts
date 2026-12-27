import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { errorsOf } from "./errorsOf";
import { readModelSource } from "./readModelSource";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of a model from its parts and from what it states. */
export function readModelRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"model" | "supplied-model">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const source = readModelSource(request, key);
  if (source.value === null)
    return { success: false, value: null, errors: errorsOf(source), warnings: source.warnings ?? [] };
  const rig = AutoMovieKinematicsRigMaking.model(source.value);
  return rigAnswer(
    rig.value,
    [...errorsOf(source), ...errorsOf(rig)],
    [...(source.warnings ?? []), ...(rig.warnings ?? [])],
  );
}
