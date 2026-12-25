import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { STILT_UNITS } from "./STILT_UNITS";
import { declareStilt } from "./declareStilt";

/** Declare a walking stilt. */
export function createStilt(
  params: AutoMovieArchetypeStilt.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStilt.Affordance,
  AutoMovieArchetypeStilt.Dimension
> {
  const { id, location, colors, strap, brace, ...sizes } = params;
  return declareStilt({
    family: "stilt",
    units: STILT_UNITS,
    seed,
    fixed: {
      ...sizes,
      strapWidth: strap?.width, strapRise: strap?.rise, strapThickness: strap?.thickness,
      brace: brace?.height, braceDiameter: brace?.diameter,
      cuff: brace?.cuff, cuffHeight: brace?.cuffHeight, cuffWall: brace?.wall,
      cuffOpening: brace === undefined ? undefined : (brace.opening ?? CUFF_OPENING),
    },
    limits: {
      ...authoredLimits<AutoMovieArchetypeStilt.Dimension>(STILT_UNITS, {
        length: "The foot plate has a length.",
        width: "The foot plate has a width.",
        platform: "The foot plate has a thickness.",
        poleDiameter: "The pole is round.",
        mass: "The stilt has a weight.",
        ...(strap === undefined ? {} : {
          strapWidth: "The strap is a band.",
          strapRise: "The strap passes over a foot.",
          strapThickness: "The strap has a thickness.",
        }),
        ...(brace === undefined ? {} : {
          brace: "The brace stands beside the shin.",
          braceDiameter: "The brace is a round bar.",
          cuff: "The cuff goes round the calf.",
          cuffHeight: "The cuff has a height.",
          cuffWall: "The cuff has a wall.",
        }),
      }),
      ...(brace === undefined ? {} : {
        cuffOpening: {
          required: true as const, minimum: 0, maximum: 180, open: "both" as const, unit: "degrees" as const,
          source: "The calf enters the cuff in front, and the cuff holds it on both sides.",
        },
      }),
      height: {
        ...authoredLimit<AutoMovieArchetypeStilt.Dimension>("m", "The foot plate stands clear of the floor."), minimum: "platform",
      },
    },
    constraints: [
      ...(strap === undefined ? [] : [
        { terms: { width: 1, strapThickness: -2 }, minimum: 0, reason: "A foot fits between the strap's two ends." },
      ]),
    ],
  }, { id, location, colors, strap, brace });
}

/** Estimated part of the circle that a cuff leaves open where its author states none, degrees. */
const CUFF_OPENING: number = 100;
