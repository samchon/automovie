import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { FIRE_RING_BANDS } from "./FIRE_RING_BANDS";
import { FIRE_RING_COLORS } from "./FIRE_RING_COLORS";
import { FIRE_RING_SEGMENTS } from "./FIRE_RING_SEGMENTS";
import { FIRE_RING_UNITS } from "./FIRE_RING_UNITS";
import { declareFireRing } from "./declareFireRing";

/** Declare a campground fire ring. */
export function createFireRingArchetype(
  params: AutoMovieArchetypeFireRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  Dimension
> {
  const { kind, id, location, source, plates, colors, ...fixed } = params;
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "fireRing",
    units: FIRE_RING_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: {
          campground: {
            choices: {
              source: specimenChoice<Dimension>(
                source,
                FIRE_RING_BANDS.campground,
                FIRE_RING_UNITS,
              ),
            },
          },
        },
      },
    },
    constraints: [
      {
        terms: { diameter: 0.5, wall: -1 },
        minimum: 0,
        reason: "The wall leaves room for the fire.",
      },
    ],
  };
  return declareFireRing(draw, location, id, plates ?? FIRE_RING_SEGMENTS, {
    ...FIRE_RING_COLORS,
    ...colors,
  });
}

type Dimension = AutoMovieArchetypeFireRing.Dimension;
