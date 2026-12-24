import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { errorsOf } from "./errorsOf";
import { garmentRig } from "./garmentRig";
import { queryErrors } from "./queryErrors";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of a garment that nobody wears from its cut. */
export function readGarmentRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"garment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const cut = request.model.product(key, { type: "cut" });
  const errors: readonly IRigFinding[] = queryErrors([cut]);
  if (cut.value === null) return { success: false, value: null, errors };
  const rig = garmentRig(key.id, cut.value);
  return rigAnswer<IMadeRig | null>(
    rig.value,
    [...errors, ...errorsOf(rig)],
    rig.warnings ?? [],
  ) as IAutoMovieStagingResult<IMadeRig, IMadeRig | null>;
}
