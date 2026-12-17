import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanBodyAnatomyPrepare } from "../body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyLawCompose } from "./humanBodyLawCompose";
import { humanBodyLawStart } from "./humanBodyLawStart";

/** Preserve caller-prepared contexts. Resolve direct inputs once per invocation. */
export function humanBodyLawDefine(
  params: IAutoMovieHumanParameters,
  prepared?: IAutoMovieHumanBodyPreparation.IOutput,
): IAutoMovieResult<IAutoMovieHumanBodyLaw.IDefinition, IAutoMovieGeometryError, null> {
  return humanBodyLawCompose(
    prepared === undefined
      ? humanBodyLawStart(humanBodyAnatomyPrepare(params))
      : { type: "prepared", params, prepared },
  );
}
