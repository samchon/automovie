import type {
  IAutoMovieHumanBodySources,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanBodyPreparationOriginal } from "./humanBodyPreparationOriginal";

/** Loft exactly the requested original once; failures keep their actual diagnostics, without a fallback or unrelated generation. */
export function humanBodyPreparationLoft(
  context: IAutoMovieHumanBodySources.IOriginal,
  name: string,
): IAutoMovieHumanSourceRealization | null {
  const retained: IAutoMovieHumanSourceRealization | undefined =
    context.rawSources?.get(name);
  if (retained !== undefined) return retained;
  const definition: IAutoMovieHumanSourceDefinition | null = humanBodyPreparationOriginal(
    context,
    name,
  );
  if (definition === null) return null;
  return humanSiteViewPartLoft(definition);
}
