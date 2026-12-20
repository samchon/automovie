import type { IAutoMovieGarmentSection } from "./IAutoMovieGarmentSection";

/** Read a measured arc of the wearer's named section. Refuse a missing section. */
export interface IAutoMovieGarmentSectionMeasure {
  readonly type: "section";
  readonly section: string;
  readonly arc: Exclude<keyof IAutoMovieGarmentSection, "center">;
}
