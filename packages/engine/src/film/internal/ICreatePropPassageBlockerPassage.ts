import { IAutoMoviePropBox } from "@automovie/interface";

export interface ICreatePropPassageBlockerPassage {
  kind: "opening" | "connector";
  id: string;
  bounds: readonly IAutoMoviePropBox[];
}
