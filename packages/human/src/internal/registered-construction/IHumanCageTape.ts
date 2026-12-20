import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

export interface IHumanCageTape {
  readonly frame: IAutoMovieLoftSectionFrame;
  readonly target: number;
  readonly controls: number[];
  readonly horizontal: boolean;
}
