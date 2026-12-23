import type { IAutoMovieLoftSectionConnect } from "../../../geometry/loft/IAutoMovieLoftSectionConnect";


/** Station owner holding a connecting span. */
export interface ILoftSpanOwner {
  kind: "span";
  span: Exclude<IAutoMovieLoftSectionConnect.ISpan, { kind: "basis" }>;
}
