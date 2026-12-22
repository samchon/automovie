import type { AutoMovieHumanSide } from "@automovie/interface";

/** A side whose absence means one side of the body, which the image states. */
export interface IMirrorSide {
  /** The side its contract takes where the field is absent. */
  readonly absent: AutoMovieHumanSide;

  /** The field and value of the object it belongs to. The part's own inputs when absent. */
  readonly of?: readonly [key: string, value: string];
}
