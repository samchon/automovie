import type { IAutoMovieHumanSourceRealization, IAutoMovieHumanWalkPart, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { source } from "./source";

export function create(
  input: IAutoMovieHumanWalkPart.IInput,
): IAutoMovieHumanSourceRealization {
  const built: IAutoMovieResult<IAutoMovieHumanWalkPart.ISource> = source(
    input,
  );
  return !built.success
    ? {
        part: null,
        loft: null,
        view: null,
        diagnostics: [
          {
            producer: `walk.${input.name}`,
            level: 2,
            contract: "axis",
            detail: built.reason,
          },
        ],
      }
    : AutoMovieHumanSiteViewPart.create(built.value.input);
}
