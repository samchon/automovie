import type { IAutoMovieLoftSectionSource } from "../../../geometry/loft/IAutoMovieLoftSectionSource";


/** Station owner holding a native section source. */
export interface ILoftSourceOwner {
  kind: "source";
  data: IAutoMovieLoftSectionSource.ISource["data"];
}
