import type { IAutoMovieModelAnchor } from "@automovie/interface";

/** One stirrup and the saddle's bar it hangs from. */
export interface IDeclareEquineStirrupProps {
  /** The side it hangs on. */
  side: "left" | "right";

  /**
   * The saddle's edge its leather hangs from, `ahead` metres ahead of the
   * saddle's middle along the one given.
   */
  bar: (ahead: number) => IAutoMovieModelAnchor;

  /** Middle of the tread's top, `ahead` metres ahead of the saddle's middle. */
  tread: (ahead: number) => IAutoMovieModelAnchor;

  /** Where the tread and the leather's runs lie, ahead of the saddle's middle. */
  ahead: number;

  /** The tread's clear width, metres. */
  width: number;

  /** The tread's drop below the saddle's seat, metres. */
  drop: number;

  /** The least and greatest drop the leathers allow, metres. */
  leathers: readonly [number, number];

  /** The leather's colour. */
  color: string;
}
