import type { IAutoMovieHumanBodyMeasures, IAutoMovieLoftContract } from "@automovie/interface";

import type { IHumanBodyBox } from "../IHumanBodyBox";
import { HUMAN_BODY_BOX_ROUNDING } from "./HUMAN_BODY_BOX_ROUNDING";
import { humanBodyBoxOf } from "./humanBodyBoxOf";

/**
 * One diagnostic per level whose girth lies outside its box's range.
 *
 * `AutoMovieHumanBodyAnatomy.resolve` places every default inside the range
 * the supplied measures leave ({@link place}), so a level outside it is a
 * contradiction among the person's own measures, reported at the input; the
 * figure is still made, with the section at the nearest end ({@link IBox.tape}).
 *
 * @param measures A person's resolved measures.
 * @returns The contradictions, producer `human.inputs`, level 1.
 */
export function humanBodyBoxDiagnose(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieLoftContract.IDiagnostic[] {
  return humanBodyBoxOf(measures)
    .filter(
      (b: IHumanBodyBox.IBox): boolean =>
        b.girth < b.rhombus - HUMAN_BODY_BOX_ROUNDING || b.girth > b.box + HUMAN_BODY_BOX_ROUNDING,
    )
    .map(
      (
        b: IHumanBodyBox.IBox,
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
