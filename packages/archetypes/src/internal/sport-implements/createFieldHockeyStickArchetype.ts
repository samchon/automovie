import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { FIELD_HOCKEY_STICK_REFERENCE } from "./FIELD_HOCKEY_STICK_REFERENCE";
import { FIELD_HOCKEY_STICK_UNITS } from "./FIELD_HOCKEY_STICK_UNITS";
import { declareFieldHockeyStick } from "./declareFieldHockeyStick";

type Dimension = AutoMovieArchetypeFieldHockeyStick.Dimension;

/** Declare a field hockey stick. */
export function createFieldHockeyStickArchetype(
  params: AutoMovieArchetypeFieldHockeyStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFieldHockeyStick.Affordance, Dimension> {
  return declareFieldHockeyStick(
    withReference<Dimension>(
      {
        family: "fieldHockeyStick",
        units: FIELD_HOCKEY_STICK_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(FIELD_HOCKEY_STICK_UNITS, {
          mass: "The stick has a weight.",
          toeLength: "The head reaches from heel to toe.",
          edge: "The stick has edges.",
          ridge: "The stick has a back.",
        }),
        laws: {
          edge: scaled(0.5, quantity<Dimension>("depth")),
          ridge: scaled(0.5, quantity<Dimension>("width")),
          // From one side of the face to the far side of the back.
          across: scaled(
            0.5,
            sum(quantity<Dimension>("width"), quantity<Dimension>("ridge")),
          ),
          gauge: { type: "distance", offsets: ["across", "depth"] },
        },
        constraints: [
          {
            terms: { toeLength: 1, width: -2 },
            minimum: 0,
            reason: "The head turns up round an opening.",
          },
          {
            terms: { head: 1, toeLength: -0.5 },
            minimum: 0.001,
            reason: "The toe turns up no higher than the head.",
          },
          {
            terms: { length: 1, head: -1, gripLength: -1 },
            minimum: 0.001,
            reason: "The shaft shows between the head and the grip.",
          },
          {
            terms: { width: 1, ridge: -1 },
            minimum: 0,
            reason: "The back is no broader than the face.",
          },
          {
            terms: { depth: 1, edge: -1 },
            minimum: 0,
            reason: "The edges are no thicker than the stick.",
          },
        ],
      },
      FIELD_HOCKEY_STICK_REFERENCE,
    ),
    params,
  );
}
