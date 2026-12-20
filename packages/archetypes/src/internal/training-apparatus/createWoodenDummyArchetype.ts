import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { WOODEN_DUMMY_UNITS } from "./WOODEN_DUMMY_UNITS";
import { declareWoodenDummy } from "./declareWoodenDummy";

/** Declare a wing chun wooden dummy. */
export function createWoodenDummyArchetype(
  params: AutoMovieArchetypeWoodenDummy.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodenDummy.Affordance,
  AutoMovieArchetypeWoodenDummy.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareWoodenDummy({
    family: "woodenDummy",
    units: WOODEN_DUMMY_UNITS,
    seed,
    fixed,
    limits: {
      height: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured height of the apparatus." },
      diameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured diameter of the apparatus." },
      arm: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured arm of the apparatus." },
      leg: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured leg of the apparatus." },
      shoulder: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured shoulder of the apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the apparatus." },
      upperDrop: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured upperDrop of the apparatus." },
      lowerDrop: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured lowerDrop of the apparatus." },
      armRadius: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured armRadius of the apparatus." },
      legRadius: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured legRadius of the apparatus." },
      root: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured root of the apparatus." },
      tip: { required: true, minimum: "root", maximum: null, open: "minimum", unit: "m", source: "Measured tip of the apparatus." },
      kneeReach: { required: true, minimum: 0, maximum: "leg", open: "minimum", unit: "m", source: "Measured kneeReach of the apparatus." },
    },
    constraints: [
      { terms: { height: 1, upperDrop: -1, lowerDrop: -1, armRadius: -1 }, minimum: 0, reason: "The upper arms fit inside the top of the trunk." },
      { terms: { shoulder: 1, upperDrop: -1, lowerDrop: -1, legRadius: -1 }, minimum: 0, reason: "The knee stays above the floor." },
      { terms: { diameter: 1, root: -2, armRadius: -2 }, minimum: 0, reason: "Both upper arm roots lie inside the trunk." },
      { terms: { root: 1, armRadius: -1 }, minimum: 0, reason: "The upper arms have separate roots." },
      { terms: { upperDrop: 1, armRadius: -2 }, minimum: 0, reason: "The middle arm lies below the upper pair." },
      { terms: { lowerDrop: 1, armRadius: -1, legRadius: -1 }, minimum: 0, reason: "The middle arm clears the leg." },
    ],
  }, { id, location });
}
