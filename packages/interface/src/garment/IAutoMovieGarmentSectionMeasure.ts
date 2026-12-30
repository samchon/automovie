import type { IAutoMovieGarmentSection } from "./IAutoMovieGarmentSection";

/** Read a measured arc of the wearer's named section. Without it the figure has no value, which a finding tells. */
export interface IAutoMovieGarmentSectionMeasure {
  readonly type: "section";
  readonly section: string;
  readonly arc: Exclude<keyof IAutoMovieGarmentSection, "center" | "shape">;
}
