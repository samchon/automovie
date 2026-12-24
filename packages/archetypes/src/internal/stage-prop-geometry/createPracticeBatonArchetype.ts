import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { CLUB_REFERENCE } from "./CLUB_REFERENCE";
import { declarePracticeBaton } from "./declarePracticeBaton";

/** Declare a practice baton. */
export function createPracticeBatonArchetype(
  params: AutoMovieArchetypePracticeBaton.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePracticeBaton.Affordance,
  Dimension
> {
  return declarePracticeBaton(
    params,
    withReference<Dimension>(
      {
        family: "club",
        units: CLUB_BUILD_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(CLUB_BUILD_UNITS, {
          mass: "Weigh the actual practice baton.",
        }),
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
          model: {
            value: params.model,
            options: {
              mp24: { figures: CLUB_BUILD_MODELS.baton.mp24 },
              mp26: { figures: CLUB_BUILD_MODELS.baton.mp26 },
              specimen: {
                limits: authoredLimits<Dimension>(CLUB_BUILD_UNITS, {
                  length: "The author's baton has a length.",
                }),
              },
            },
          },
        },
      },
      CLUB_REFERENCE.baton,
    ),
  );
}

type Dimension = AutoMovieArchetypeClub.Dimension;
