import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { specimenLimits } from "../authored-measures/specimenLimits";
import { CART_BANDS } from "./CART_BANDS";
import { CART_HEIGHT_LIMIT } from "./CART_HEIGHT_LIMIT";
import { CART_LENGTH_LIMIT } from "./CART_LENGTH_LIMIT";
import { CART_LIMITS } from "./CART_LIMITS";
import { CART_MODELS } from "./CART_MODELS";
import { CART_MODEL_LIMITS } from "./CART_MODEL_LIMITS";
import { CART_UNITS } from "./CART_UNITS";
import type { ICartFigures } from "./ICartFigures";
import type { ICartModels } from "./ICartModels";
import { fitCartShafts } from "./fitCartShafts";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Model = AutoMovieArchetypeCart.Model;
type Params = Omit<AutoMovieArchetypeCart.IParams, "kind">;
type Option = IAutoMovieModelOption<Dimension>;

/**
 * One kind's published sizes and read models. A kind with read models also takes a
 * specimen, whose author states what a read model would give.
 *
 * @param harnessed Whether its shafts are fitted to a horse, so that their length and
 *   the room behind the horse follow from each other.
 */
export function catalogueCart(
  kind: AutoMovieArchetypeCart.Kind,
  params: Params,
  harnessed: boolean,
): Option {
  const { figures, castors, shafts, ranges }: Readonly<ICartModels> = CART_MODELS;
  const models = figures[kind];
  const wheels = castors[kind];
  const { clearance, ...bands } = CART_BANDS[kind];
  const measured: Readonly<Partial<Record<string, ICartFigures>>> =
    params.measurements ?? {};
  const modelOf = (name: Model, row: ICartFigures): Option => {
    const open = CART_MODEL_LIMITS[name];
    const horses = ranges[name]?.withersHeight;
    const read = shafts[name];
    return {
      figures: row,
      bands: harnessed && read === undefined ? { ...bands, clearance } : bands,
      fixed: open === undefined ? {} : measured[name],
      limits: {
        ...open,
        ...(harnessed
          ? { withersHeight: horses ?? CART_HEIGHT_LIMIT }
          : {}),
      },
      ...(harnessed ? fitCartShafts(params, read ?? null) : {}),
    };
  };
  const specimen = (rows: readonly ICartFigures[]): Option => {
    const byLength: boolean = params.shaftLength !== undefined;
    return {
      limits: {
        ...specimenLimits<Dimension>([...rows, bands], CART_UNITS, Object.keys(CART_LIMITS[kind])),
        ...(harnessed
          ? {
              withersHeight: CART_HEIGHT_LIMIT,
              [byLength ? "shaftLength" : "clearance"]: CART_LENGTH_LIMIT,
            }
          : {}),
      },
      ...(harnessed ? fitCartShafts(params, null) : {}),
    };
  };
  return {
    ...(models === undefined ? { bands } : {}),
    choices: {
      ...(models === undefined && params.model === undefined
        ? {}
        : {
            model: {
              value: params.model,
              options:
                models === undefined
                  ? {}
                  : {
                      ...Object.fromEntries(
                        (Object.entries(models) as [Model, ICartFigures][]).map(
                          ([name, row]) => [name, modelOf(name, row)],
                        ),
                      ),
                      specimen: specimen(Object.values(models)),
                    },
            },
          }),
      ...(!harnessed && params.shaft !== undefined
        ? { shaft: { value: params.shaft, options: {} } }
        : {}),
      ...(wheels === undefined && params.castor === undefined
        ? {}
        : {
            castor: {
              value: params.castor,
              options: Object.fromEntries(
                Object.entries(wheels ?? {}).map(([name, row]) => [name, { figures: row }]),
              ),
            },
          }),
    },
  };
}
