import type {
  AutoMovieHumanSide as Side,
  IAutoMovieMotionFrameTargetSite as Site,
} from "@automovie/interface";

export interface IMountLeg {
  readonly side: Side;
  readonly leave: number;
  readonly land: number;
  readonly lift: number;
  readonly peg: Site;
  readonly flank?: Site;
}
