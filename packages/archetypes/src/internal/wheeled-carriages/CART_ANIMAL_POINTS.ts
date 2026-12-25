import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * Which coordinate of which site of the animal each size is, by what draws the cart. The
 * first of the sites that the animal has gives it: an ox in a yoke alone has no
 * `withers`, and is hooked on at its yoke's `hitch`.
 */
export const CART_ANIMAL_POINTS: Readonly<
  Record<
    "harness" | "pole",
    readonly {
      readonly dimension: AutoMovieArchetypeCart.AnimalDimension;
      readonly sites: readonly string[];
      readonly axis: "x" | "y" | "z";
    }[]
  >
> = {
  harness: [
    { dimension: "withersAhead", sites: ["withers"], axis: "z" },
    { dimension: "buttockAhead", sites: ["buttock"], axis: "z" },
    { dimension: "tugAhead", sites: ["leftTug"], axis: "z" },
    { dimension: "tugX", sites: ["leftTug"], axis: "x" },
    { dimension: "tugHeight", sites: ["leftTug"], axis: "y" },
    { dimension: "terretX", sites: ["leftTerret"], axis: "x" },
    { dimension: "terretHeight", sites: ["leftTerret"], axis: "y" },
    { dimension: "draftHeight", sites: ["leftDraft"], axis: "y" },
  ],
  pole: [{ dimension: "yokeHeight", sites: ["withers", "hitch"], axis: "y" }],
};
