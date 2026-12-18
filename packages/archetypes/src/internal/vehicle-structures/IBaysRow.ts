import type { IAutoMovieModelElement } from "@automovie/interface";

/** What a wall's run of bays states. */
export interface IBaysRow {
  /** The run's name; its posts are `<id>-post-N` and its windows `<id>-window-N`. */
  id: string;

  /** Where the run lies across the wall, metres from the model's centre plane. */
  x: readonly [number, number];

  /** Where the run lies in height, metres. */
  y: readonly [number, number];

  /** Where the run begins and ends along the vehicle, metres. */
  z: readonly [number, number];

  /** The longest step from one post to the next, metres. */
  most: number;

  /** A post's size along the run, metres. */
  post: number;

  /** Look of the posts. */
  frame: Omit<IAutoMovieModelElement, "id" | "shape">;

  /** Look of the windows. */
  glass: Omit<IAutoMovieModelElement, "id" | "shape">;
}
