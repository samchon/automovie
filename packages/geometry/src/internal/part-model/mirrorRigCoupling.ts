import type { IAutoMovieRigCoupling, IAutoMovieVector3 } from "@automovie/interface";

import { mirrorHolds } from "../model-runtime/mirrorHolds";

/**
 * State a coupling in a reflected part.
 *
 * Joints keep the sense of their coordinates there, so only what a coupling states in a frame
 * changes: the direction from which a swing counts and what a loop holds.
 *
 * @param across The axis of the part that the reflection turns back.
 * @param facing What a direction in the frame of a ball becomes. The axis of the ball changes by
 *   the same rule, so the angle between them stays.
 * @param end The link or the site that stands for an end of a loop. Its frame must be the
 *   reflected one with its X turned back, or its Z where `across` is `"z"`, as a contact is.
 */
export function mirrorRigCoupling(
  row: IAutoMovieRigCoupling,
  across: "x" | "y" | "z",
  facing: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  end: (id: string) => string,
): IAutoMovieRigCoupling {
  switch (row.type) {
    case "swing":
      return { ...row, from: facing(row.from) };
    case "loop":
      return {
        ...row,
        a: end(row.a),
        b: end(row.b),
        hold: mirrorHolds(row.hold, across === "z" ? "z" : "x"),
      };
    case "sum":
    case "table":
    case "rod":
    case "latch":
      return row;
  }
}
