import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { ROUNDABOUT_FIT } from "./ROUNDABOUT_FIT";
import { ROUNDABOUT_UNITS } from "./ROUNDABOUT_UNITS";
import { declareRoundaboutDisc } from "./declareRoundaboutDisc";

/** A disc with grab bars that turns on a spindle. */
export function declareRoundabout(
  params: AutoMovieArchetypeRoundabout.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.Affordance,
  Dimension
> {
  const { location, id, bars = ROUNDABOUT_FIT.bars, colors: chosen, ...sizes } = params;
  const colors = { ...FIXTURE_COLORS.roundabout, ...chosen };
  const disc = declareRoundaboutDisc(bars, colors);
  return {
    type: "model",
    location,
    id: id ?? "roundabout",
    name: "roundabout",
    draw: authoredDraw<Dimension>(
      "roundabout",
      ROUNDABOUT_UNITS,
      sizes,
      undefined,
      ROUNDABOUT_FIT.constraints,
      undefined,
      ROUNDABOUT_FIT.laws,
    ),
    groups: disc.groups,
    parts: [
      {
        id: "spindle",
        color: colors.spindle,
        shape: {
          type: "strut",
          radius: quantity<Dimension>("spindleRadius"),
          from: { part: null },
          to: {
            part: null,
            offset: {
              y: difference(
                quantity<Dimension>("height"),
                quantity<Dimension>("deck"),
              ),
            },
          },
        },
      },
      ...disc.parts,
    ],
    connections: disc.connections,
    joints: disc.joints,
    sites: disc.sites,
    // The spindle stays fixed. The rest of the mass belongs to the deck and
    // whichever posts the compiler places, even when a choice omits the row.
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [{
        parts: ["spindle"],
        mass: difference(quantity<Dimension>("mass"), quantity<Dimension>("discMass")),
      }],
      material: "steel",
    },
  };
}

type Dimension = AutoMovieArchetypeRoundabout.Dimension;
