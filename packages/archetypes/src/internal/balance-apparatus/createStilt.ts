import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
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
  const { id, location, strap, brace, ...sizes } = params;
  return declareStilt({
    family: "stilt",
    units: STILT_UNITS,
    seed,
    fixed: {
      ...sizes,
      strapWidth: strap?.width, strapRise: strap?.rise, strapThickness: strap?.thickness,
      brace: brace?.height, braceDiameter: brace?.diameter,
      cuff: brace?.cuff, cuffHeight: brace?.cuffHeight, cuffWall: brace?.wall,
    },
    limits: {
      ...authoredLimits<AutoMovieArchetypeStilt.Dimension>(STILT_UNITS, {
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
      height: { required: true, minimum: "platform", maximum: null, open: "minimum", unit: "m", source: "Measured height of the installed apparatus." },
      length: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured length of the installed apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the installed apparatus." },
      width: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured width of the installed apparatus." },
      platform: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured platform of the installed apparatus." },
      poleDiameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured poleDiameter of the installed apparatus." },
    },
    // @todo Waits for geometry's relation between parts: the pole's head lies wholly
    // under the platform, and the strap's two feet stand apart on it. It replaces
    // these inequalities.
    constraints: [
      { terms: { width: 1, poleDiameter: -1 }, minimum: 0, reason: "The platform covers the pole across its width." },
      { terms: { length: 1, poleDiameter: -1 }, minimum: 0, reason: "The platform covers the pole heel to toe." },
      ...(strap === undefined ? [] : [
        { terms: { width: 1, strapThickness: -2 }, minimum: 0, reason: "A foot fits between the strap's two ends." },
        { terms: { length: 1, strapWidth: -1 }, minimum: 0, reason: "The strap is fastened to the platform over its width." },
      ]),
      ...(brace === undefined ? [] : [
        { terms: { brace: 1, cuffHeight: -0.5 }, minimum: 0, reason: "The cuff stands above the platform." },
      ]),
    ],
  }, { id, location, strap, brace });
}
