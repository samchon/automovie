import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeFootballFlag } from "../../models/sport/equipment/AutoMovieArchetypeFootballFlag";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { withReference } from "../authored-measures/withReference";
import { FOOTBALL_FLAG_BANDS } from "./FOOTBALL_FLAG_BANDS";
import { declareFootballFlag } from "./declareFootballFlag";

const { INCH } = AutoMovieArchetypeUnits;

/**
 * What a flag measures where its author says nothing, metres and degrees: the
 * middle of what the rules allow, and an estimated fold.
 */
const REFERENCE = {
  length: 15.5 * INCH,
  width: 1.9 * INCH,
  thickness: 0.06 * INCH,
  fold: 80,
} as const;

/** Declare one flag of a flag football belt. */
export function createFootballFlagArchetype(
  params: AutoMovieArchetypeFootballFlag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFootballFlag.Affordance,
  Dimension
> {
  const units = {
    length: "m",
    width: "m",
    thickness: "m",
    fold: "degrees",
    lengths: "",
    mass: "kg",
  } as const;
  return declareFootballFlag(
    withReference<Dimension>(
      {
        family: "footballFlag",
        units,
        seed,
        bands: FOOTBALL_FLAG_BANDS,
        fixed: { ...params, lengths: params.lengths ?? 5 },
        limits: {
          ...authoredLimits<Dimension>(units, { mass: "Weigh the flag." }),
          lengths: countLimit(1, "A flag hangs in one length at least.", MOST_COPIES),
          fold: {
            unit: "degrees",
            minimum: 0,
            maximum: 180,
            required: true,
            source: "A strip folds back on itself at most.",
          },
        },
      },
      REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeFootballFlag.Dimension;
