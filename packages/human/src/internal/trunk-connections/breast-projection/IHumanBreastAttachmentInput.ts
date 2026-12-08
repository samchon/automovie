import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieViewPart,
} from "@automovie/interface";

/** Measured chest wall and breast mound sources at one mammary port. */
export interface IHumanBreastAttachmentInput {
  /** Conic loft source of the chest/trunk wall. */
  readonly trunk: IAutoMovieViewPart;
  /** Conic loft source of the positive-side breast mound. */
  readonly breast: IAutoMovieViewPart;
  /** Mammary port host loop on the trunk chart. */
  readonly loop: IAutoMovieConstructionPortLoop;
  /** Distance from the breast's first station to its receiving rail, mm. */
  readonly rail: number;
}
