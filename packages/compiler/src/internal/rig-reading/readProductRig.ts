import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/**
 * Read the rig of any declaration kind whose owner registers a `"rig"` product on the
 * model provider.
 */
export function readProductRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const rig = request.model.product(key as never, { type: "rig" });
  const { errors, warnings } = queryFindings([rig]);
  if (rig.value === null)
    return { success: false, value: null, errors, warnings };
  const value: IMadeRig = rig.value.id === key.id
    ? rig.value
    : { ...rig.value, id: key.id };
  return rigAnswer(value, errors, warnings);
}
