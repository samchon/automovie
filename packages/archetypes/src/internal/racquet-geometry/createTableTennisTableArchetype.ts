import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTableTennisTable } from "../../models/sport/court/AutoMovieArchetypeTableTennisTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { TABLE_TENNIS_TABLE_REFERENCE } from "./TABLE_TENNIS_TABLE_REFERENCE";
import { TABLE_TENNIS_TABLE_UNITS } from "./TABLE_TENNIS_TABLE_UNITS";
import { declareTableTennisTable } from "./declareTableTennisTable";

type Dimension = AutoMovieArchetypeTableTennisTable.Dimension;

/** Declare a table tennis table, the ITTF Laws' unless sizes are stated. */
export function createTableTennisTableArchetype(
  params: AutoMovieArchetypeTableTennisTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableTennisTable.Affordance,
  Dimension
> {
  return declareTableTennisTable(
    params,
    withReference<Dimension>(
      {
        family: "tableTennisTable",
        units: TABLE_TENNIS_TABLE_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(TABLE_TENNIS_TABLE_UNITS, {
          mass: "Weigh the table, supports and net together.",
        }),
        constraints: [
          {
            terms: { inset: 1, leg: -0.5 },
            minimum: 0,
            reason: "The legs stand under the top.",
          },
          {
            terms: { width: 0.5, inset: -1, leg: -0.5 },
            minimum: 0,
            reason: "The legs stand apart across the table.",
          },
          {
            terms: { length: 0.5, inset: -1, leg: -0.5, clampWidth: -0.5 },
            minimum: 0,
            reason: "The net's clamps lie between the legs.",
          },
          {
            terms: { net: 1, netBand: -1 },
            minimum: 0,
            reason: "The net's band is part of its height.",
          },
          {
            terms: { netMesh: 1, twine: -1 },
            minimum: 0,
            reason: "The net is open between its strings.",
          },
          {
            terms: { overhang: 1, post: -2 },
            minimum: 0,
            reason: "The net's posts stand outside the side lines.",
          },
          {
            terms: { height: 1, top: -1, clampThickness: -1 },
            minimum: 0,
            reason: "The clamps lie under the top and off the floor.",
          },
        ],
      },
      TABLE_TENNIS_TABLE_REFERENCE,
    ),
  );
}
