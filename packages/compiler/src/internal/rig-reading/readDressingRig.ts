import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { dressingRig } from "./dressingRig";
import { errorsOf } from "./errorsOf";
import { queryErrors } from "./queryErrors";
import { rigAnswer } from "./rigAnswer";

/** Make the rig of a dressing from its layers. */
export function readDressingRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"dressing">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const layers = request.model.product(key, { type: "layers" });
  const errors: readonly IRigFinding[] = queryErrors([layers]);
  if (layers.value === null) return { success: false, value: null, errors };
  const rig = dressingRig(key.id, layers.value);
  return rigAnswer(
    rig.value,
    [...errors, ...errorsOf(rig)],
    rig.warnings ?? [],
  );
}
