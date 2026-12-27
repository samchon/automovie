import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

type Axis = IAutoMovieModelDrawingFinish.Axis;

/** The next two axes in cyclic order, so that a section seen against its axis runs counterclockwise. */
export const SECTION_AXES: Readonly<Record<Axis, readonly [first: Axis, second: Axis]>> = {
  x: ["y", "z"],
  y: ["z", "x"],
  z: ["x", "y"],
};
