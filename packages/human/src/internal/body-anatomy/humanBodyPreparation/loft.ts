import type { IAutoMovieHumanBodySources, IAutoMovieHumanSourceDefinition, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { AutoMovieHumanSiteViewPart } from "../../../generation/AutoMovieHumanSiteViewPart";

import { original } from "./original";

export function loft(
  context: IAutoMovieHumanBodySources.IOriginal,
  name: string,
): IAutoMovieHumanSourceRealization | null {
  const retained: IAutoMovieHumanSourceRealization | undefined =
    context.rawSources?.get(name);
  if (retained !== undefined) return retained;
  const definition: IAutoMovieHumanSourceDefinition | null = original(
    context,
    name,
  );
  if (definition === null) return null;
  return AutoMovieHumanSiteViewPart.loft(definition);
}
