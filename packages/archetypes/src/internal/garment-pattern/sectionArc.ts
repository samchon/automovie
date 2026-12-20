import type {
  IAutoMovieGarmentSection,
  IAutoMovieGarmentSectionMeasure,
} from "@automovie/interface";

/** Name the wearer's section or supply independent flat drafting dimensions. */
export function sectionArc(
  source: string | Omit<IAutoMovieGarmentSection, "center">,
  arc: IAutoMovieGarmentSectionMeasure["arc"],
): number | IAutoMovieGarmentSectionMeasure {
  return typeof source === "string"
    ? { type: "section", section: source, arc }
    : source[arc];
}
