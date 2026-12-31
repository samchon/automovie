import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** The tube has a bore between its two walls. */
export const TUBE_BORE: IAutoMovieModelConstraint<"diameter" | "tubeWall"> = {
  terms: { diameter: 1, tubeWall: -2 },
  minimum: 0,
  open: "minimum",
  reason: "The tube diameter exceeds the thickness of both walls.",
};
