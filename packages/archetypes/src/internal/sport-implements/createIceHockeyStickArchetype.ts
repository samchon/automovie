import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { ICE_HOCKEY_STICK_BANDS } from "./ICE_HOCKEY_STICK_BANDS";
import { ICE_HOCKEY_STICK_REFERENCE } from "./ICE_HOCKEY_STICK_REFERENCE";
import { ICE_HOCKEY_STICK_UNITS } from "./ICE_HOCKEY_STICK_UNITS";
import { declareIceHockeyStick } from "./declareIceHockeyStick";

type Dimension = AutoMovieArchetypeIceHockeyStick.Dimension;

/** Declare an ice hockey stick. */
export function createIceHockeyStickArchetype(
  params: AutoMovieArchetypeIceHockeyStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeIceHockeyStick.Affordance, Dimension> {
  return declareIceHockeyStick(
    withReference<Dimension>(
      {
        family: "iceHockeyStick",
        units: ICE_HOCKEY_STICK_UNITS,
        seed,
        fixed: params,
        bands: ICE_HOCKEY_STICK_BANDS,
        limits: {
          mass: authoredLimit("kg", "The stick has a weight."),
          bladeThickness: authoredLimit("m", "The blade has a thickness."),
          curve: ruleLimit(
            "m",
            0,
            null,
            "A blade is straight or curved toward its face.",
          ),
          lie: {
            required: true,
            minimum: 90,
            maximum: 180,
            open: "maximum",
            unit: "degrees",
            source: "A shaft stands on the blade's heel or leans away from the toe.",
          },
        },
        laws: { lean: difference(quantity<Dimension>("lie"), 90) },
        constraints: [
          {
            terms: { length: 1, neck: -1 },
            minimum: 0.001,
            reason: "The shaft rises out of the heel.",
          },
          {
            terms: { reach: 1, bladeThickness: -1 },
            minimum: 0,
            reason: "The blade is longer than it is thick.",
          },
        ],
      },
      ICE_HOCKEY_STICK_REFERENCE,
    ),
    params,
  );
}
