import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { quantity } from "../authored-measures/quantity";
import { CART_HARNESS_CONSTRAINTS } from "./CART_HARNESS_CONSTRAINTS";
import type { ICartBody } from "./ICartBody";
import type { ICartBuild } from "./ICartBuild";
import { addCartTerms } from "./addCartTerms";
import { declareCartHandShafts } from "./declareCartHandShafts";
import { declareCartHarnessShafts } from "./declareCartHarnessShafts";
import { declareCartPole } from "./declareCartPole";
import { fitCartPole } from "./fitCartPole";
import { fitCartShafts } from "./fitCartShafts";
import { measureCartTerms } from "./measureCartTerms";
import { readCartAnimal } from "./readCartAnimal";

/** What an author's two-wheeler is drawn by, with the rows that fit it to the body. */
export function drawCartBody(
  draught: AutoMovieArchetypeCart.Draught,
  body: ICartBody,
  params: Pick<AutoMovieArchetypeCart.IParams, "animal" | "shaftLength" | "tongueHeight">,
): ICartBuild {
  switch (draught) {
    case "harness":
      return {
        forms: [declareCartHarnessShafts(body.floor)],
        constraints: [
          ...CART_HARNESS_CONSTRAINTS,
          {
            terms: addCartTerms([1, { singleTreeAhead: 1 }], [-1, body.front]),
            minimum: 0,
            reason: "The single tree stands ahead of the body.",
          },
        ],
        laws: fitCartShafts(params, null).laws,
        figures: readCartAnimal(params.animal, "harness"),
      };
    case "hands":
      return {
        forms: [
          declareCartHandShafts(
            body,
            measureCartTerms(
              addCartTerms([1, body.front], [1, { shaftLength: 1 }]),
            ),
          ),
        ],
        constraints: [
          {
            terms: { shaftLength: 1, gripLength: -1 },
            minimum: 0,
            reason: "The hands hold the shafts ahead of the body.",
          },
        ],
        laws: {},
      };
    case "pole": {
      const { constraints, ...fit } = fitCartPole(params);
      return {
        forms: [declareCartPole(quantity("tongueHeight"))],
        constraints: [
          ...constraints,
          {
            terms: addCartTerms([1, { poleLength: 1 }], [-1, body.front]),
            minimum: 0,
            reason: "The pole reaches ahead of the body.",
          },
        ],
        ...fit,
      };
    }
  }
}
