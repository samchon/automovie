import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { authoredLimits } from "../authored-measures/authoredLimits";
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
  const { id, location, mount, play, ...sizes } = params;
  return declareWoodenDummy({
    family: "woodenDummy",
    units: WOODEN_DUMMY_UNITS,
    seed,
    fixed: {
      ...sizes, play,
      mountSpan: mount?.span, mountUpper: mount?.upper, mountLower: mount?.lower,
      slat: mount?.slat, slatDepth: mount?.slatDepth, post: mount?.post,
    },
    limits: {
      ...authoredLimits<AutoMovieArchetypeWoodenDummy.Dimension>(WOODEN_DUMMY_UNITS, {
        ...(play === undefined ? {} : { play: "An arm turns a little in its mortise." }),
        ...(mount === undefined ? {} : {
          mountSpan: "The trunk hangs between two posts.",
          mountUpper: "The upper slat lies above the floor.",
          mountLower: "The lower slat lies above the floor.",
          slat: "A slat has a height.",
          slatDepth: "A slat has a thickness.",
          post: "A post is a square timber.",
        }),
      }),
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
    // @todo The arms' roots must lie in the trunk, and the slats pass through it. It
    // waits for geometry's relation of one end of a part to another part.
    constraints: [
      { terms: { height: 1, upperDrop: -1, lowerDrop: -1, armRadius: -1 }, minimum: 0, reason: "The upper arms fit inside the top of the trunk." },
      { terms: { diameter: 1, root: -2, armRadius: -2 }, minimum: 0, reason: "Both upper arm roots lie inside the trunk." },
      ...(mount === undefined ? [] : [
        { terms: { mountUpper: 1, mountLower: -1, slat: -1 }, minimum: 0, reason: "The two slats lie apart." },
        {
          terms: { mountLower: 1, slat: -0.5, shoulder: -1, upperDrop: 1, lowerDrop: 1 }, minimum: 0,
          reason: "The lower slat passes through the trunk.",
        },
        {
          terms: { mountUpper: -1, slat: -0.5, shoulder: 1, upperDrop: -1, lowerDrop: -1, height: 1 }, minimum: 0,
          reason: "The upper slat passes through the trunk.",
        },
      ]),
    ],
  }, { id, location, mount, play });
}
