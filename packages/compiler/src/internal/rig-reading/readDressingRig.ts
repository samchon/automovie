import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { errorsOf } from "./errorsOf";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of a dressing from its layers. */
export function readDressingRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"dressing">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const layers = request.model.product(key, { type: "layers" });
  const { errors, warnings } = queryFindings([layers]);
  if (layers.value === null)
    return { success: false, value: null, errors, warnings };
  const rig = AutoMovieKinematicsRigMaking.dressing(key.id, layers.value);
  return rigAnswer(
    rig.value,
    [...errors, ...errorsOf(rig)],
    [...warnings, ...(rig.warnings ?? [])],
  );
}
