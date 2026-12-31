import type { AutoMovieArchetypeCart } from "../../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_BETWEEN_HUBS } from "../../wheeled-carriages/CART_BETWEEN_HUBS";
import type { ICartFigures } from "../../wheeled-carriages/ICartFigures";
import { addCartTerms } from "../../wheeled-carriages/addCartTerms";
import { limitOwnCart } from "../../wheeled-carriages/limitOwnCart";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { readCartAnimal } from "../../wheeled-carriages/readCartAnimal";
import { referOwnCart } from "../../wheeled-carriages/referOwnCart";
import { CART_STOCK } from "./CART_STOCK";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartPlan } from "./ICartPlan";
import type { ICartStand } from "./ICartStand";
import type { ICartWheelStock } from "./ICartWheelStock";
import { cartBed } from "./cartBed";
import { cartBench } from "./cartBench";
import { cartCabin } from "./cartCabin";
import { cartChest } from "./cartChest";
import { cartHandShafts } from "./cartHandShafts";
import { cartHarnessShafts } from "./cartHarnessShafts";
import { cartOnOneAxle } from "./cartOnOneAxle";
import { cartOnTwoAxles } from "./cartOnTwoAxles";
import { cartPlatform } from "./cartPlatform";
import { cartPole } from "./cartPole";

/**
 * A carrier that its author states by its parts: how many axles it has, what stands on them and
 * what it is drawn by.
 */
export function planOwnCart(params: AutoMovieArchetypeCart.IOwnPartParams, paint: CartPaint): ICartPlan {
  const { carrier, hood, animal, spokes = 12 } = params;
  const stock: ICartWheelStock = { ...CART_STOCK, ...params.materials };
  const { tongueHeight, ...reference } = referOwnCart(carrier, hood !== undefined);
  const plan = (outfits: readonly ICartOutfit[], sizes: ICartFigures): ICartPlan => ({
    outfits,
    sizes: { ...reference, ...sizes },
    limits: limitOwnCart({
      kind: "own",
      carrier,
      ...(params.shaftLength === undefined ? {} : { shaftLength: 1 }),
    }),
    read: [],
  });
  const low: ICartFigures = tongueHeight === undefined ? {} : { tongueHeight };
  if (carrier.body === "cabin") return plan([cartCabin([spokes, spokes], stock, paint)], {});
  const stand: ICartStand = standOf(carrier.body, params, paint);
  if (carrier.axles === 2)
    return plan([cartOnTwoAxles(stand, [spokes, spokes], stock, paint)], low);
  const rolling: ICartOutfit = cartOnOneAxle(stand, { track: 1 }, spokes, stock, paint);
  switch (carrier.draught) {
    case "harness":
      return plan(
        [
          rolling,
          cartHarnessShafts(
            stand.corner,
            params.shaftLength === undefined ? "clearance" : "shaftLength",
            paint,
          ),
          {
            constraints: [
              {
                terms: addCartTerms([1, { singleTreeAhead: 1 }], [-1, stand.front]),
                minimum: 0,
                reason: "The single tree stands ahead of the body.",
              },
            ],
          },
        ],
        readCartAnimal(animal, "harness"),
      );
    case "hands":
      return plan(
        [
          rolling,
          cartHandShafts(
            stand,
            measureCartTerms(addCartTerms([1, stand.front], [1, { shaftLength: 1 }])),
            paint,
          ),
          {
            constraints: [
              {
                terms: { shaftLength: 1, gripLength: -1 },
                minimum: 0,
                reason: "The hands hold the shafts ahead of the body.",
              },
            ],
          },
        ],
        {},
      );
    case "pole": {
      const { yokeHeight } = readCartAnimal(animal, "pole");
      return plan(
        [
          rolling,
          cartPole(yokeHeight !== undefined, paint),
          {
            constraints: [
              {
                terms: addCartTerms([1, { poleLength: 1 }], [-1, stand.front]),
                minimum: 0,
                reason: "The pole reaches ahead of the body.",
              },
            ],
          },
        ],
        yokeHeight === undefined ? low : { yokeHeight, tongueHeight: yokeHeight },
      );
    }
  }
}

function standOf(
  body: AutoMovieArchetypeCart.OpenBody,
  { carrier, hood }: AutoMovieArchetypeCart.IOwnPartParams,
  paint: CartPaint,
): ICartStand {
  switch (body) {
    case "bench":
      return cartBench(
        {
          half: CART_BETWEEN_HUBS,
          cushion: addCartTerms([1, CART_BETWEEN_HUBS], [-1, { cushionInset: 1 }]),
          front: { seatAhead: 1, footRoom: 1 },
          dash: carrier.dash === true,
          back: carrier.back === true,
          ...(hood === undefined ? {} : { hood }),
        },
        paint,
      );
    case "bed":
      return cartBed(carrier.axles, paint);
    case "chest":
      return cartChest(carrier.hook === true, paint);
    case "platform":
      return cartPlatform(paint);
  }
}
