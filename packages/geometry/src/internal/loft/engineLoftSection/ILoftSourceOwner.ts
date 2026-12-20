import type { IAutoMovieLoftSectionSource } from "@automovie/interface";

/** Station owner holding a native section source. */
export interface ILoftSourceOwner {
  kind: "source";
  data: IAutoMovieLoftSectionSource.ISource["data"];
}
