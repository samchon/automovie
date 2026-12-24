import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGolfTee } from "../../models/sport/equipment/AutoMovieArchetypeGolfTee";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { withReference } from "../authored-measures/withReference";
import { GOLF_TEE_REFERENCE } from "./GOLF_TEE_REFERENCE";
import { GOLF_TEE_UNITS } from "./GOLF_TEE_UNITS";
import { declareGolfTee } from "./declareGolfTee";

/** Declare a planted golf tee. */
export function createGolfTeeArchetype(
  params: AutoMovieArchetypeGolfTee.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<"seat", Dimension> {
  return declareGolfTee(
    withReference<Dimension>(
      {
        family: "golfTee",
        units: GOLF_TEE_UNITS,
        seed,
        fixed: params,
        limits: {
          height: {
            unit: "m",
            required: true,
            minimum: "flare",
            open: "minimum",
            maximum: null,
            source: "The tee neck must stand above the ground.",
          },
          ...(params.buried === undefined
            ? {}
            : { buried: authoredLimit<Dimension>("m", "The tee is pushed in.") }),
        },
        constraints: [
          {
            terms: { head: 1, lipWidth: -1, seat: -1 },
            minimum: 0,
            reason: "The lip rises from round the seat.",
          },
          {
            terms: { head: 1, stem: -1 },
            minimum: 0,
            reason: "The tee flares to its cup.",
          },
        ],
      },
      GOLF_TEE_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeGolfTee.Dimension;
