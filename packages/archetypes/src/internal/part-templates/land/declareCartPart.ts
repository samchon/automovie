import type { IAutoMovieModelDraw, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRunner } from "../../../templates/mechanisms/AutoMovieArchetypeRunner";
import type { AutoMovieArchetypeCart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_COLORS } from "../../wheeled-carriages/CART_COLORS";
import { CART_HEIGHT_LIMIT } from "../../wheeled-carriages/CART_HEIGHT_LIMIT";
import { CART_UNITS } from "../../wheeled-carriages/CART_UNITS";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { sized } from "../mechanism/sized";
import { spokeCount } from "../mechanism/spokeCount";
import { CART_PART_UNITS } from "./CART_PART_UNITS";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import type { ICartPlan } from "./ICartPlan";
import { planNamedCart } from "./planNamedCart";
import { planOwnCart } from "./planOwnCart";

const ANIMAL: ReadonlySet<string> = new Set<AutoMovieArchetypeCart.AnimalDimension>([
  "withersHeight",
  "withersAhead",
  "buttockAhead",
  "tugAhead",
  "tugX",
  "tugHeight",
  "terretX",
  "terretHeight",
  "draftHeight",
  "yokeHeight",
  "yokeGap",
]);

const NAMES = Object.keys(CART_UNITS).filter(
  (name): name is Exclude<AutoMovieArchetypeCart.Dimension, AutoMovieArchetypeCart.AnimalDimension> => !ANIMAL.has(name),
);

/**
 * Declare a carrier on its wheels, drawn by animals or by hand, whose only or hind axle lies over
 * the origin and whose front is `+Z`.
 *
 * Its iron weighs what its volume does, and the rest of its mass goes to its wood and its cloth.
 */
export function declareCartPart(
  params: AutoMovieArchetypeCart.INamedPartParams | AutoMovieArchetypeCart.IOwnPartParams,
  runner?: typeof AutoMovieArchetypeRunner.part,
): IAutoMoviePartAssembly {
  const paint: CartPaint = { ...CART_COLORS, ...params.colors };
  const { outfits, sizes, limits, read, choices }: ICartPlan =
    params.kind === "own" ? planOwnCart(params, paint) : planNamedCart(params, paint);
  const stated: Partial<Record<AutoMovieArchetypeCart.Dimension, PartMeasure>> = {};
  for (const name of NAMES) stated[name] = params[name];
  const own = sized<CartName>(sizes, stated);
  const laws: NonNullable<IAutoMovieModelDraw<CartName>["laws"]> = Object.assign(
    {},
    ...outfits.map((outfit) => outfit.laws),
  );
  return declareDrawnPart<CartName>(
    {
      family: "cart",
      units: CART_PART_UNITS,
      ...(choices === undefined ? {} : { choices }),
      limits: {
        ...(own.withersHeight === undefined ? {} : { withersHeight: CART_HEIGHT_LIMIT }),
        ...limits,
      },
      laws,
      constraints: outfits.flatMap(({ constraints = [] }) => constraints),
    },
    own,
    () =>
      declareMechanismPart({
        members: {
          body: {
            solids: Object.assign({}, ...outfits.map(({ solids }) => solids)),
            sites: Object.assign({}, ...outfits.map(({ sites }) => sites)),
          },
          ...Object.assign({}, ...outfits.map(({ members }) => members)),
        },
        couplings: outfits.flatMap(({ couplings = [] }) => couplings),
        opposed: outfits.flatMap(({ opposed = [] }) => opposed),
        pairs: outfits.flatMap(({ pairs = [] }) => pairs),
        // Without a stated number each kind has its own.
        ...(params.spokes === undefined ? {} : { counts: { spokes: spokeCount(params.spokes) } }),
        totalKg: CART_SIZE.mass,
        ...(params.drawings === undefined ? {} : { drawings: params.drawings }),
      }, runner),
    [...new Set([...read, ...(Object.keys(limits) as CartName[])])].filter(
      (name) => own[name] === undefined && laws[name] === undefined,
    ),
  );
}
