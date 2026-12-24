import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { withReference } from "../authored-measures/withReference";
import { TABLE_REFERENCE } from "./TABLE_REFERENCE";
import { TABLE_SIZES } from "./TABLE_SIZES";
import { TABLE_STATED } from "./TABLE_STATED";
import { TABLE_UNITS } from "./TABLE_UNITS";
import { tableFits } from "./tableFits";

type Dimension = AutoMovieArchetypeTable.Dimension;
type Kind = AutoMovieArchetypeTable.Kind;

/** What every kind has, whether it comes from a reference, a size or an author. */
const SHARED: readonly Dimension[] = ["height", "length", "depth", "mass"];

/** The size a sheet lists in steps, which a `specimen` states. */
const STEPPED: Readonly<Partial<Record<Kind, Partial<Record<Dimension, string>>>>> = {
  serviceCounter: { length: "Measure the counter's length." },
  pupilDesk: { height: "Measure the top above the floor." },
};

/** The dimensions of the table family and the sizes its makers list. */
export function drawTable(
  params: AutoMovieArchetypeTable.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { kind } = params;
  const option = (of: Kind): IAutoMovieModelOption<Dimension> => {
    const stepped = STEPPED[of];
    return {
      limits: foreignLimits<Dimension>(
        TABLE_UNITS,
        sizesOf(kind),
        sizesOf(of),
        `A ${of} has it.`,
      ),
      ...(stepped === undefined
        ? {}
        : {
            choices: {
              size: {
                value: params.size,
                options: {
                  ...Object.fromEntries(
                    Object.entries<Readonly<Partial<Record<Dimension, number>>>>(
                      TABLE_SIZES[of] ?? {},
                    ).map(([size, figures]) => [size, { figures }]),
                  ),
                  specimen: { limits: authoredLimits(TABLE_UNITS, stepped) },
                },
              },
            },
          }),
    };
  };
  return withReference<Dimension>(
    {
      family: "table",
      units: TABLE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      limits: authoredLimits<Dimension>(TABLE_UNITS, TABLE_STATED[kind]),
      constraints: tableFits(kind),
      choices: {
        kind: {
          value: kind,
          options: {
            dining: option("dining"),
            desk: option("desk"),
            counter: option("counter"),
            coffee: option("coffee"),
            bar: option("bar"),
            serviceCounter: option("serviceCounter"),
            workbench: option("workbench"),
            pupilDesk: option("pupilDesk"),
            altar: option("altar"),
          },
        },
      },
    },
    TABLE_REFERENCE[kind],
  );
}

const sizesOf = (kind: Kind): Dimension[] => [
  ...SHARED,
  ...(Object.keys(TABLE_REFERENCE[kind]) as Dimension[]),
];
