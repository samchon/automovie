import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSleeve } from "../../models/gym/AutoMovieArchetypeSleeve";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { LOAD_COLORS } from "../load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../load-models/LOAD_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { SLEEVE_PAIRS } from "./SLEEVE_PAIRS";
import { SLEEVE_SPINS } from "./SLEEVE_SPINS";
import { sleevedBar } from "./sleevedBar";

/** A straight shaft along `X`, its middle at the origin, with a sleeve on either end. */
export function declareLoadedBarPart(
  params: AutoMovieArchetypeSleeve.IBarParams,
): IAutoMoviePartAssembly {
  const { between, shaftDiameter, grip, hand, leftSleeve, rightSleeve } = params;
  const radius: IStandingBodies.Measure = M.times(0.5, shaftDiameter);
  const held = (side: 1 | -1): IStandingBodies.ISite => ({
    at: [M.times(0.5 * side, grip), 0, 0],
    turn: PART_FRAMES.Y_TO_NEG_Z,
    surface: { type: "span", length: hand, radius },
    holds: { turnX: { type: "open" } },
  });
  return declareStandingBodies({
    base: "bar",
    bodies: {
      bar: {
        solids: {
          shaft: {
            shape: roundRod(between, radius),
            at: [M.times(-0.5, between), 0, 0],
            turn: PART_FRAMES.Y_TO_POS_X_ROLL,
            material: params.material ?? "steel",
            color: params.color ?? LOAD_COLORS.barbell.shaft,
            weight: { type: "measured", kg: params.shaftKg },
            drawing: params.drawing ?? dressOf(LOAD_DRESSES.barbell, "shaft"),
          },
        },
        sites: { leftGrip: held(1), rightGrip: held(-1) },
      },
    },
    ...sleevedBar(between, leftSleeve, rightSleeve),
    // Independent sleeves may carry different loads or have different bearing limits.
    ...(leftSleeve === rightSleeve
      ? {
          rig: {
            symmetries: [
              declareMirrorSymmetry([["leftGrip", "rightGrip"], ...SLEEVE_PAIRS], SLEEVE_SPINS),
            ],
          },
        }
      : {}),
  });
}
