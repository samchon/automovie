import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_BETWEEN_HUBS } from "./CART_BETWEEN_HUBS";
import type { ICartBody } from "./ICartBody";
import { addCartTerms } from "./addCartTerms";
import { declareCartBed } from "./declareCartBed";
import { declareCartBench } from "./declareCartBench";
import { declareCartChest } from "./declareCartChest";
import { declareCartPintle } from "./declareCartPintle";
import { declareCartPlatform } from "./declareCartPlatform";

/** The open body that an author's carrier has, with what is fitted to it. */
export function carryCartBody(
  body: AutoMovieArchetypeCart.OpenBody,
  carrier: AutoMovieArchetypeCart.Traits,
  hood: AutoMovieArchetypeCart.IHood | undefined,
): ICartBody {
  const axle: string = carrier.axles === 1 ? "axle" : "rear-axle";
  switch (body) {
    case "bench":
      return declareCartBench({
        axle,
        half: CART_BETWEEN_HUBS,
        cushion: addCartTerms([1, CART_BETWEEN_HUBS], [-1, { cushionInset: 1 }]),
        front: { seatAhead: 1, footRoom: 1 },
        dash: carrier.dash === true,
        back: carrier.back === true,
        ...(hood === undefined ? {} : { hood }),
      });
    case "bed":
      return declareCartBed(carrier.axles === 1 ? null : { wheelbase: 0.5 });
    case "chest": {
      const chest: ICartBody = declareCartChest(axle);
      if (carrier.hook !== true) return chest;
      const { parts, sites = [] } = declareCartPintle();
      return {
        ...chest,
        form: {
          ...chest.form,
          parts: [...chest.form.parts, ...parts],
          sites: [...(chest.form.sites ?? []), ...sites],
        },
      };
    }
    case "platform":
      return declareCartPlatform(axle);
  }
}
