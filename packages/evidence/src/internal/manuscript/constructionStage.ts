import type { AutoMovieEvidenceProductionStage } from "../../narrative/AutoMovieEvidenceProductionStage";
import type { IProductionConfigProps } from "../configuration/IProductionConfigProps";
import type { AuthoredLayer } from "./AuthoredLayer";

/**
 * Reads one layer's construction stage, treating an omitted brief stage as
 * disabled.
 */
export function constructionStage(
  props: IProductionConfigProps,
  layer: AuthoredLayer,
): AutoMovieEvidenceProductionStage {
  return props.construction[layer] ?? "disabled";
}
