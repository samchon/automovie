import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTransitionRack } from "../../models/sport/equipment/AutoMovieArchetypeTransitionRack";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { TRANSITION_RACK_REFERENCE } from "./TRANSITION_RACK_REFERENCE";
import { TRANSITION_RACK_UNITS } from "./TRANSITION_RACK_UNITS";
import { declareTransitionRack } from "./declareTransitionRack";

/** Declare one bay of a triathlon transition rack. */
export function createTransitionRackArchetype(
  params: AutoMovieArchetypeTransitionRack.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitionRack.Affordance,
  Dimension
> {
  return declareTransitionRack(
    withReference<Dimension>(
      {
        family: "transitionRack",
        units: TRANSITION_RACK_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(TRANSITION_RACK_UNITS, {
            length: "The bay has a length.",
            height: "The bar stands above the ground.",
            barDiameter: "The bar is a tube.",
            mass: "Weigh the complete frame.",
          }),
          ...statedLimits<Dimension>(params, TRANSITION_RACK_UNITS, {
            legDiameter: "The legs are tubes.",
          }),
        },
        laws: openLaws<Dimension>(params, {
          // Authored: a rack is welded of one tube.
          legDiameter: scaled(1, quantity<Dimension>("barDiameter")),
        }),
        constraints: [
          {
            terms: { height: 1, barDiameter: -0.5, legDiameter: -0.5 },
            minimum: 0,
            reason: "The legs rise from the floor to the bar.",
          },
        ],
      },
      TRANSITION_RACK_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeTransitionRack.Dimension;
