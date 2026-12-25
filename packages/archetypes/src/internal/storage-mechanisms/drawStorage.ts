import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { STORAGE_MODELS } from "./STORAGE_MODELS";
import { STORAGE_REFERENCE } from "./STORAGE_REFERENCE";
import { STORAGE_UNITS } from "./STORAGE_UNITS";
import { storageFits } from "./storageFits";
import { storageSizes } from "./storageSizes";

type Dimension = AutoMovieArchetypeStorage.Dimension;

/** The read models by kind; most kinds have none. */
const LISTED: Readonly<
  Partial<Record<AutoMovieArchetypeStorage.Kind, Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>>>
> = STORAGE_MODELS;

/**
 * The dimensions of a piece of storage, which follow from the parts it has, and
 * the catalogue models of a named one.
 *
 * @param count The drawers or shelves that share its height.
 */
export function drawStorage(
  params: AutoMovieArchetypeStorage.IParams,
  form: Readonly<AutoMovieArchetypeStorage.IForm>,
  count: number,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const own: readonly Dimension[] = storageSizes(form);
  const models: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>>>
  > =
    params.form === undefined ? (LISTED[params.kind] ?? {}) : {};
  /** What a named model fixes and a specimen states. */
  const modelled: ReadonlySet<string> = new Set(
    Object.values(models).flatMap((figures) => Object.keys(figures)),
  );
  const limitsOf = (sizes: readonly Dimension[]) =>
    Object.fromEntries(sizes.map((size) => [size, limitOf(size)])) as Partial<
      Record<Dimension, IAutoMovieModelLimit<Dimension>>
    >;
  return withReference<Dimension>(
    {
      family: "storage",
      units: STORAGE_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: params,
      // A slide is as long as its travel where the case has room for it.
      laws:
        form.front === "drawers"
          ? {
              slideLength: {
                operator: "min",
                left: quantity("travel"),
                right: difference<Dimension>(
                  difference(quantity("depth"), quantity("leaf")),
                  sum(quantity("panel"), quantity("rearGap")),
                ),
              },
            }
          : {},
      limits: limitsOf(
        own.filter(
          (size) =>
            !modelled.has(size) &&
            (size !== "slideLength" || params.slideLength !== undefined),
        ),
      ),
      constraints: storageFits(form, count),
      choices: {
        ...(modelled.size > 0
          ? {
              model: modelChoice<Dimension>(
                params.model,
                models,
                STORAGE_UNITS,
                limitsOf(own.filter((size) => modelled.has(size))),
              ),
            }
          : {}),
        parts: foreignSizes<Dimension>(STORAGE_UNITS, own),
      },
    },
    params.form === undefined ? STORAGE_REFERENCE[params.kind] : {},
  );
}

/** Above zero, and a door up to where it lies along its wall. */
function limitOf(size: Dimension): IAutoMovieModelLimit<Dimension> {
  return size === "swing"
    ? {
        ...angleLimit<Dimension>(
          0,
          180,
          "A door opens until it lies along its wall.",
        ),
        open: "minimum",
      }
    : authoredLimit(STORAGE_UNITS[size], `The piece of storage has a ${size}.`);
}
