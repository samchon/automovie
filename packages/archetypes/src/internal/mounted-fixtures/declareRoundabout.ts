import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { authoredDraw } from "../device-parts/authoredDraw";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";
import { ROUNDABOUT_UNITS } from "./ROUNDABOUT_UNITS";
import { declareRoundaboutDisc } from "./declareRoundaboutDisc";

/** A disc with grab bars that turns on a spindle. */
export function declareRoundabout(
  params: AutoMovieArchetypeRoundabout.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.Affordance,
  Dimension
> {
  const { location, id, bars = BARS, colors: chosen, ...sizes } = params;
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
      [
        {
          terms: { height: 1, deck: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The platform turns above the ground.",
        },
        {
          terms: { radius: 1, spindleRadius: -1 },
          minimum: 0,
          reason: "The spindle stands inside the platform.",
        },
        {
          terms: { radius: 1, inboard: -1 },
          minimum: 0,
          reason: "The grab bars stand on their own side of the spindle.",
        },
        {
          terms: { barHeight: 1, gripLength: -1 },
          minimum: 0,
          reason: "A hand's hold lies on its bar.",
        },
        {
          terms: { mass: 1, discMass: -1 },
          minimum: 0,
          reason: "The disc is a part of the roundabout's mass.",
        },
      ],
      undefined,
      {
        barReach: difference(
          quantity<Dimension>("radius"),
          quantity<Dimension>("inboard"),
        ),
      },
    ),
    relations: disc.relations,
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
    repeats: disc.repeats,
    joints: disc.joints,
    sites: disc.sites,
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [
        {
          parts: disc.joints.flatMap(({ carries }) => carries),
          mass: quantity<Dimension>("discMass"),
        },
      ],
      material: "steel",
    },
  };
}

/** Grab bars of a disc whose author states no count: estimated. */
const BARS: number = 4;

type Dimension = AutoMovieArchetypeRoundabout.Dimension;
