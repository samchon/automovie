import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { TARGET_FORMS } from "./TARGET_FORMS";
import { TARGET_REFERENCE } from "./TARGET_REFERENCE";
import { TARGET_UNITS } from "./TARGET_UNITS";
import { declareTarget } from "./declareTarget";

/** Declare a target on a wall or on a stand of its own. */
export function createTargetArchetype(
  params: AutoMovieArchetypeTarget.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTarget.Affordance, Dimension> {
  return declareTarget(
    withReference<Dimension>(
      {
        family: "target",
        units: TARGET_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(TARGET_UNITS, {
          mass: "Weigh the target with what it stands on.",
        }),
        constraints: [
          {
            terms: { width: 1, face: -1 },
            minimum: 0,
            reason: "The scoring face lies on the target's width.",
          },
          {
            terms: { height: 1, face: -1 },
            minimum: 0,
            reason: "The scoring face lies on the target's height.",
          },
          {
            terms: { middle: 2, height: -1 },
            minimum: 0,
            reason: "The target hangs above the floor.",
          },
        ],
      },
      TARGET_REFERENCE[params.kind],
    ),
    params,
    { ...TARGET_FORMS[params.kind], ...params.form },
  );
}

type Dimension = AutoMovieArchetypeTarget.Dimension;
