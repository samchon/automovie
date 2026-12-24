import type { IAutoMovieHumanHairRope } from "@automovie/interface";

/** What leads the hair at one place of the scalp, for one head and one length. */
export interface IHumanHairLead {
  /** Unit direction of the root: forward, up and right. */
  readonly root: Float64Array;

  /**
   * Way over the head from the root at `WAYS` even steps, four numbers each: a
   * unit direction and the distance off the skin, metres.
   */
  readonly ways: Float64Array;

  /** Length along the hair's axis, metres. */
  readonly length: number;

  /** Angle off the skin at the root, radians. */
  readonly rise: number;

  /** Share of the length that keeps the way. */
  readonly hold: number;

  /** Turn of the ends toward the head, radians. */
  readonly turn: number;

  /** Width of a lock, metres. */
  readonly width: number;

  /** Share by which a lock draws together at its tip. */
  readonly gather: number;

  /** Share by which some locks are shorter. */
  readonly stagger: number;

  /** Share of the follicles that grow. */
  readonly weight: number;

  /** Index of the tie, minus one for free hair. */
  readonly tie: number;

  /** How each lock is bound. */
  readonly rope: IAutoMovieHumanHairRope | null;

  /** Whether hair joins along the way. */
  readonly row: boolean;
}
