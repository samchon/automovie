import type { IAutoMovieLoftSectionConnect } from "@automovie/interface";

/** Station owner holding a connecting span. */
export interface ILoftSpanOwner {
  kind: "span";
  span: Exclude<IAutoMovieLoftSectionConnect.ISpan, { kind: "basis" }>;
}
