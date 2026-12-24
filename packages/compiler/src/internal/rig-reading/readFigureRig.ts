import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { queryErrors } from "./queryErrors";
import { relativeFinding } from "./relativeFinding";
import { rigAnswer } from "./rigAnswer";

/** Hand on the rig that the generator of a figure makes. A skin has the rig of its wearer. */
export function readFigureRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"human" | "skin">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const rig = request.model.product(key, { type: "rig" });
  const errors: readonly IRigFinding[] = queryErrors([rig]);
  const warnings: readonly IRigFinding[] = (rig.warnings ?? []).map(
    relativeFinding,
  );
  if (rig.value === null)
    return { success: false, value: null, errors, warnings };
  return rigAnswer({ ...rig.value, id: key.id }, errors, warnings);
}
