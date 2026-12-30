import type { IAutoMovieModelDraw } from "@automovie/interface";

import { DRUM_SIDES } from "./DRUM_SIDES";

type Dimension = "drumFlat" | "drumShell" | "drumHalfAngle" | "drumCorner";

/** The envelope of the turning drum reaches a corner at half a sector from a flat. */
export function drumLaws(
  sheet: number,
): NonNullable<IAutoMovieModelDraw<Dimension>["laws"]> {
  return {
    drumHalfAngle: { operator: "/", left: 180, right: DRUM_SIDES },
    drumShell: { operator: "+", left: { dimension: "drumFlat" }, right: sheet },
    drumCorner: {
      type: "incline", projection: "drumShell", angle: "drumHalfAngle", axis: "along",
    },
  };
}
