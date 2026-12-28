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

/** Make the rig of a garment that nobody wears from its cut. */
export function readGarmentRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"garment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const cut = request.model.product(key, { type: "cut" });
  const { errors, warnings } = queryFindings([cut]);
  if (cut.value === null)
    return { success: false, value: null, errors, warnings };
  const rig = AutoMovieKinematicsRigMaking.garment(key.id, cut.value);
  return rigAnswer<IMadeRig | null>(
    rig.value,
    [...errors, ...errorsOf(rig)],
    [...warnings, ...(rig.warnings ?? [])],
  ) as IAutoMovieStagingResult<IMadeRig, IMadeRig | null>;
}
