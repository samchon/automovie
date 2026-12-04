import type { IAutoMovieHumanBodyBox, IAutoMovieHumanBodyMeasures, IAutoMovieLoftContract } from "@automovie/interface";

import { ROUNDING } from "./ROUNDING";
import { of } from "./of";

export function diagnose(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieLoftContract.IDiagnostic[] {
  return of(measures)
    .filter(
      (b: IAutoMovieHumanBodyBox.IBox): boolean =>
        b.girth < b.rhombus - ROUNDING || b.girth > b.box + ROUNDING,
    )
    .map(
      (
        b: IAutoMovieHumanBodyBox.IBox,
      ): IAutoMovieLoftContract.IDiagnostic => ({
        producer: "human.inputs",
        level: 1,
        contract: `the ${b.level} girth lies inside its breadth and depth's box`,
        detail:
          `${b.level}: breadth ${b.breadth.toFixed(1)} mm, depth ${b.depth.toFixed(1)} mm, girth ${b.girth.toFixed(1)} mm ` +
          `${b.girth < b.rhombus ? "below the rhombus" : "above the box"}; a convex section touching that box takes ` +
          `${b.rhombus.toFixed(1)} to ${b.box.toFixed(1)} mm, so the section takes ${b.tape.toFixed(1)} mm`,
      }),
    );
}
