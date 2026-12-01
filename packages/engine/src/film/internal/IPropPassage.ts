import { IAutoMoviePropBox } from "@automovie/interface";

/** A passage a prop may block: an opening or a connector, with its bounds. */
export interface ICreatePropPassageBlockerPassage {
  kind: "opening" | "connector";
  id: string;
  bounds: readonly IAutoMoviePropBox[];
}
