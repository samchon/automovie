import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

export interface IHumanCageTape {
  readonly frame: IAutoMovieLoftSectionFrame;
  readonly target: number;
  readonly controls: number[];
  /** Fraction of the transverse change carried by an intervening ring. */
  readonly influence?: ReadonlyMap<number, number>;
  readonly horizontal: boolean;
}
