import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { TABLE_REFERENCE } from "./TABLE_REFERENCE";
import { TABLE_SIZES } from "./TABLE_SIZES";
import { TABLE_UNITS } from "./TABLE_UNITS";
import { tableFits } from "./tableFits";
import { tableSizes } from "./tableSizes";

type Dimension = AutoMovieArchetypeTable.Dimension;

/** The read models by kind; most kinds have none. */
const LISTED: Readonly<
  Partial<Record<AutoMovieArchetypeTable.Kind, Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>>>
> = TABLE_SIZES;

/** How an author takes the sizes that few tables have a reference for. */
const TAKEN: Readonly<Partial<Record<Dimension, string>>> = {
  mass: "Weigh the assembled table without shipping materials.",
  length: "Measure the installed run of the top.",
  height: "Measure the top above the floor.",
};

/**
 * The dimensions of a table, which follow from what carries its top, and the
 * sizes that the maker of a named one lists.
 */
export function drawTable(
  params: AutoMovieArchetypeTable.IParams,
  form: Readonly<AutoMovieArchetypeTable.IForm>,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const own: readonly Dimension[] = tableSizes(form);
  const listed: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>>>
  > =
    params.form === undefined ? (LISTED[params.kind] ?? {}) : {};
  /** What a listed size fixes and a specimen states. */
  const stepped: ReadonlySet<string> = new Set(
    Object.values(listed).flatMap((figures) => Object.keys(figures)),
  );
  const reasons = (sizes: readonly Dimension[]) =>
    Object.fromEntries(
      sizes.map((size) => [size, TAKEN[size] ?? `The table has a ${size}.`]),
    ) as Partial<Record<Dimension, string>>;
  return withReference<Dimension>(
    {
      family: "table",
      units: TABLE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      limits: authoredLimits<Dimension>(
        TABLE_UNITS,
        reasons(own.filter((size) => !stepped.has(size))),
      ),
      constraints: tableFits(form.support),
      choices: {
        ...(stepped.size > 0
          ? {
              size: modelChoice<Dimension>(
                params.size,
                listed,
                TABLE_UNITS,
                reasons(own.filter((size) => stepped.has(size))),
              ),
            }
          : {}),
        parts: foreignSizes<Dimension>(TABLE_UNITS, own),
      },
    },
    params.form === undefined ? TABLE_REFERENCE[params.kind] : {},
  );
}
