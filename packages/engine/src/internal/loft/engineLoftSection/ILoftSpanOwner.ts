import type { IAutoMovieLoftSectionConnect } from "@automovie/interface";

export interface ILoftSpanOwner {
  kind: "span";
  span: Exclude<IAutoMovieLoftSectionConnect.ISpan, { kind: "basis" }>;
}
