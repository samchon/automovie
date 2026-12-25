import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { CLUB_REFERENCE } from "./CLUB_REFERENCE";
import { declarePracticeBaton } from "./declarePracticeBaton";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Declare a practice baton. */
export function createPracticeBatonArchetype(
  params: AutoMovieArchetypePracticeBaton.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePracticeBaton.Affordance,
  Dimension
> {
  const { colors: _colors, ...fixed } = params;
  return declarePracticeBaton(
    params,
    withReference<Dimension>(
      {
        family: "club",
        units: CLUB_BUILD_UNITS,
        seed,
        fixed,
        limits: authoredLimits<Dimension>(CLUB_BUILD_UNITS, {
          mass: "Weigh the actual practice baton.",
          gripLength: "The hand takes a run of the baton.",
        }),
        laws: {
          // The hand's place reaches both ways to the nearer of butt and blow.
          gripLength: scaled(2, {
            operator: "min",
            left: quantity<Dimension>("hold"),
            right: difference(
              quantity<Dimension>("length"),
              sum(quantity<Dimension>("hold"), quantity<Dimension>("sweet")),
            ),
          }),
        },
        constraints: [
          {
            terms: { hold: 1, gripLength: -0.5 },
            minimum: 0,
            reason: "The whole hand is on the baton.",
          },
          {
            terms: { length: 1, hold: -1, gripLength: -0.5, sweet: -1 },
            minimum: 0,
            reason: "The baton strikes above the hand.",
          },
        ],
        choices: {
          kind: { value: "baton", options: { baton: {} } },
          model: modelChoice<Dimension>(
            params.model,
            CLUB_BUILD_MODELS.baton,
            CLUB_BUILD_UNITS,
            { length: "The author's baton has a length." },
          ),
        },
      },
      CLUB_REFERENCE.baton,
    ),
  );
}

type Dimension = AutoMovieArchetypeClub.Dimension;
