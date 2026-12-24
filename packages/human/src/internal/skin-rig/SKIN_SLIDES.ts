import type { IAutoMovieVector3 } from "@automovie/interface";

/** The slides of a link that carries skin, along the axes of its parent. */
export const SKIN_SLIDES: readonly {
  /** Id of the axis of the joint. */
  readonly id: string;

  /** The axis of the parent. */
  readonly axis: keyof IAutoMovieVector3;

  /** Its direction. */
  readonly way: IAutoMovieVector3;
}[] = [
  { id: "slideX", axis: "x", way: { x: 1, y: 0, z: 0 } },
  { id: "slideY", axis: "y", way: { x: 0, y: 1, z: 0 } },
  { id: "slideZ", axis: "z", way: { x: 0, y: 0, z: 1 } },
];
