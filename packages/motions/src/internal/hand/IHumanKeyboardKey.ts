import type { AutoMovieHumanSide } from "@automovie/interface";

/** A key's centre in the frame of the keyboard's `homeRow`, and its hand. */
export interface IHumanKeyboardKey {
  /** Metres toward the typist's right. */
  readonly x: number;

  /** Metres toward the typist. */
  readonly z: number;

  /** The hand on the key's side of the keyboard. */
  readonly side: AutoMovieHumanSide;
}
