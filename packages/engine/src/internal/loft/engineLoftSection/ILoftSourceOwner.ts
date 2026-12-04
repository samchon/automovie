import type { IAutoMovieLoftSectionSource } from "@automovie/interface";

export interface ILoftSourceOwner {
  kind: "source";
  data: IAutoMovieLoftSectionSource.ISource["data"];
}
