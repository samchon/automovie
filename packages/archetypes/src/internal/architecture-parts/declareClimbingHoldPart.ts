import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeClimbingHold as ClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { CLIMBING_HOLD_COLOR } from "../mounted-fixtures/CLIMBING_HOLD_COLOR";
import { CLIMBING_HOLD_UNITS } from "../mounted-fixtures/CLIMBING_HOLD_UNITS";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = ClimbingHold.Dimension;

/** Declare a wall-mounted climbing ledge as a reusable part. */
export function declareClimbingHoldPart(
  params: ClimbingHold.IPartParams = {},
): IAutoMoviePartAssembly {
  const { color = CLIMBING_HOLD_COLOR, ...stated } = params;
  return declareDrawnPart<Dimension>(
    {
      family: "climbingHold",
      units: CLIMBING_HOLD_UNITS,
      limits: {
        width: authoredLimit("m", "Climbing hold width"),
        rise: authoredLimit("m", "Climbing hold rise"),
        depth: authoredLimit("m", "Climbing hold depth"),
        mass: authoredLimit("kg", "Climbing hold mass"),
      },
    },
    sized<Dimension>(ClimbingHold.REFERENCE, stated),
    ({ width, rise, depth, mass }) =>
      declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              ledge: {
                shape: { type: "box", width, height: rise, depth },
                at: [0, M.times(0.5, rise), M.times(0.5, depth)],
                material: "composite",
                color,
                weight: { type: "allocated" },
                drawing: dressOf(FITTING_DETAILS.climbingHold, "ledge"),
              },
            },
            sites: {
              grip: edgeSite(width, [0, rise, depth], facing("+z", "+x")),
              toe: padSite([width, depth], [0, rise, M.times(0.5, depth)], facing("+y")),
            },
          },
        },
        totalKg: mass,
      }),
  );
}
