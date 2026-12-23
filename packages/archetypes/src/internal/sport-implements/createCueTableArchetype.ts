import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { CUE_TABLE_BANDS } from "./CUE_TABLE_BANDS";
import { CUE_TABLE_REFERENCE } from "./CUE_TABLE_REFERENCE";
import { CUE_TABLE_UNITS } from "./CUE_TABLE_UNITS";
import { declareCueTable } from "./declareCueTable";

type Dimension = AutoMovieArchetypeCueTable.Dimension;

/** Declare a pool table. */
export function createCueTableArchetype(
  params: AutoMovieArchetypeCueTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCueTable.Affordance,
  Dimension
> {
  return declareCueTable(
    withReference<Dimension>(
      {
        family: "cueTable",
        units: CUE_TABLE_UNITS,
        seed,
        limits: authoredLimits<Dimension>(CUE_TABLE_UNITS, {
          mass: "Weigh the complete assembly in kilograms.",
        }),
        fixed: params,
        bands: CUE_TABLE_BANDS,
        // The two equal sides of the corner that the mouth cuts across.
        laws: { cut: { type: "inscribed-side", diameter: "mouth", ratio: 1 } },
        constraints: [
          {
            terms: { rail: 1, pocket: -1 },
            minimum: 0,
            reason: "The pockets lie inside the cabinet, under the rails.",
          },
          {
            terms: { pocket: 1, bagWall: -1, ballDiameter: -0.5 },
            minimum: 0,
            reason: "A ball falls into a pocket's bag.",
          },
          {
            terms: { bagDepth: 1, bagWall: -1 },
            minimum: 0,
            reason: "A bag is deeper than its floor is thick.",
          },
          {
            terms: { height: 1, bedDepth: -1, bagDepth: -1 },
            minimum: 0,
            reason: "The bags hang off the floor.",
          },
        ],
      },
      CUE_TABLE_REFERENCE,
    ),
    params,
  );
}
