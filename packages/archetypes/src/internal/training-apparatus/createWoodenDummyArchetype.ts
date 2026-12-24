import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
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
  const { id, location, colors, mount, play, ...sizes } = params;
  return declareWoodenDummy({
    family: "woodenDummy",
    units: WOODEN_DUMMY_UNITS,
    seed,
    fixed: {
      ...sizes, play,
      mountSpan: mount?.span, mountUpper: mount?.upper, mountLower: mount?.lower,
      slat: mount?.slat, slatDepth: mount?.slatDepth, post: mount?.post, give: mount?.give,
    },
    limits: {
      ...authoredLimits<AutoMovieArchetypeWoodenDummy.Dimension>(WOODEN_DUMMY_UNITS, {
        height: "The trunk has a height.",
        diameter: "The trunk is a round post.",
        arm: "An arm reaches out of the trunk.",
        leg: "The leg reaches out of the trunk.",
        shoulder: "The upper arms leave the trunk above the floor.",
        mass: "The dummy is weighed.",
        upperDrop: "The middle arm lies below the upper two.",
        lowerDrop: "The leg lies below the middle arm.",
        armRadius: "An arm is a round peg.",
        legRadius: "The leg is a round bar.",
        root: "The upper arms leave the trunk beside its middle.",
        below: "The trunk reaches below its leg.",
        ...(play === undefined ? {} : { play: "An arm turns a little in its mortise." }),
        ...(mount?.give === undefined ? {} : { give: "The slats bend under a blow." }),
        ...(mount === undefined ? {} : {
          mountSpan: "The trunk hangs between two posts.",
          mountUpper: "The upper slat lies above the floor.",
          mountLower: "The lower slat lies above the floor.",
          slat: "A slat has a height.",
          slatDepth: "A slat has a thickness.",
          post: "A post is a square timber.",
        }),
      }),
      tip: { required: true, minimum: "root", maximum: null, open: "minimum", unit: "m", source: "The upper arms spread from their roots." },
      kneeReach: { required: true, minimum: 0, maximum: "leg", open: "minimum", unit: "m", source: "The leg bends down before its end." },
    },
    // The trunk ends with the leg's root where its author states no more.
    laws: { below: scaled(1, quantity<AutoMovieArchetypeWoodenDummy.Dimension>("legRadius")) },
    // Each slat passes through the trunk within its height.
    constraints: mount === undefined ? [] : [
      {
        terms: { mountLower: 1, slat: -0.5, shoulder: -1, upperDrop: 1, lowerDrop: 1, below: 1 }, minimum: 0,
        reason: "The lower slat passes through the trunk.",
      },
      {
        terms: { mountUpper: -1, slat: -0.5, shoulder: 1, upperDrop: -1, lowerDrop: -1, below: -1, height: 1 }, minimum: 0,
        reason: "The upper slat passes through the trunk.",
      },
    ],
  }, { id, location, colors, mount, play });
}
