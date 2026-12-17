import type {
  IAutoMovieModelAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One stirrup and the saddle's bar it hangs from. */
export interface IDeclareEquineStirrupProps {
  /** The side it hangs on. */
  side: "left" | "right";

  /** The saddle's edge its leather hangs from; its `z` is the tread's. */
  bar: IAutoMovieModelAnchor;

  /** Middle of the tread's top, metres in the model's axes. */
  tread: IAutoMovieVector3;

  /** The tread's clear width, metres. */
  width: number;

  /** The tread's drop below the saddle's seat, metres. */
  drop: number;

  /** The least and greatest drop the leathers allow, metres. */
  leathers: readonly [number, number];

  /** The leather's colour. */
  color: string;
}
