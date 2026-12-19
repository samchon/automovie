import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelDimensions,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { HORSE_BODY } from "../quadruped-anatomy/HORSE_BODY";
import type { ICartChoices } from "./ICartChoices";
import type { ICartFigures } from "./ICartFigures";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Option = IAutoMovieModelOption<Dimension>;

/** One kind's dimensions, with its read model, castors and shafts. */
export function drawCart(
  kind: AutoMovieArchetypeCart.Kind,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed: number | undefined,
): AutoMovieArchetype.IAdmission<
  IAutoMovieModelDimensions<Dimension, ICartChoices>
> {
  return AutoMovieCoreModelCompiler.draw<Dimension, ICartChoices>({
    family: "cart",
    units: AutoMovieArchetypeCart.UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          AutoMovieArchetypeCart.KINDS.map((name) => [
            name,
            kindOf(name, params),
          ]),
        ) as Record<AutoMovieArchetypeCart.Kind, Option>,
      },
    },
  });
}

function kindOf(
  kind: AutoMovieArchetypeCart.Kind,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
): Option {
  const models = AutoMovieArchetypeCart.MODELS.figures[kind];
  const castors = AutoMovieArchetypeCart.MODELS.castors[kind];
  // Read shafts settle a cart's gap behind the horse, so only a model without
  // them takes `clearance`.
  const { clearance, ...shared } = AutoMovieArchetypeCart.BANDS[kind];
  // A choice a kind does not offer is declared empty, so the compiler refuses a
  // stated name at its axis instead of passing over it.
  return {
    bands: shared,
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(models ?? {})
            .filter(
              ([name]) =>
                params.model !== undefined ||
                isMadeFor(name as AutoMovieArchetypeCart.Model, params),
            )
            .map(([name, figures]) => [
              name,
              modelOf(
                name as AutoMovieArchetypeCart.Model,
                figures,
                params.shaft,
                clearance,
              ),
            ]),
        ),
      },
      ...(models === undefined
        ? { shaft: { value: params.shaft, options: {} } }
        : {}),
      castor: {
        value: params.castor,
        options: castors === undefined ? {} : optionsOf(castors),
      },
    },
  };
}

/**
 * Whether a read model takes the author's values: they lie in its stated
 * ranges, and it has no read shafts where a `clearance` is stated.
 */
function isMadeFor(
  model: AutoMovieArchetypeCart.Model,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
): boolean {
  if (
    params.clearance !== undefined &&
    AutoMovieArchetypeCart.MODELS.shafts[model] !== undefined
  )
    return false;
  return Object.entries(AutoMovieArchetypeCart.MODELS.ranges[model] ?? {}).every(
    ([dimension, { minimum, maximum }]) => {
      const given: number | undefined = params[dimension as Dimension];
      return (
        given === undefined ||
        AutoMovieCoreModelCompiler.fits(given, { minimum, maximum })
      );
    },
  );
}

function modelOf(
  model: AutoMovieArchetypeCart.Model,
  figures: ICartFigures,
  shaft: AutoMovieArchetypeCart.Shaft | undefined,
  clearance: IAutoMovieModelBand | undefined,
): Option {
  const range = AutoMovieArchetypeCart.MODELS.ranges[model];
  const shafts = AutoMovieArchetypeCart.MODELS.shafts[model];
  return {
    figures,
    // The read range narrows the horse's own band; the compiler takes the
    // overlap.
    ...(range === undefined ? {} : { narrows: range }),
    ...(shafts === undefined && clearance !== undefined
      ? { bands: { clearance } }
      : {}),
    // With read shafts the gap behind the horse follows from their length and
    // the horse's height, so the compiler refuses a stated clearance.
    ...(shafts === undefined
      ? {}
      : {
          laws: {
            clearance: {
              terms: [
                { factor: 1, powers: { shaftLength: 1 } },
                {
                  factor: -HORSE_BODY.buttock,
                  powers: { withersHeight: 1 },
                },
              ],
            },
          },
        }),
    choices: {
      shaft: {
        value: shaft,
        options: shafts === undefined ? {} : optionsOf(shafts),
      },
    },
  };
}

function optionsOf(
  figures: Readonly<Record<string, ICartFigures>>,
): Record<string, Option> {
  return Object.fromEntries(
    Object.entries(figures).map(([name, value]) => [name, { figures: value }]),
  );
}
