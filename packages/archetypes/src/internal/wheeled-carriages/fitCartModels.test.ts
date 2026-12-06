import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { fitCartModels } from "./fitCartModels";

describe("fitCartModels", (): void => {
  const carts = AutoMovieArchetypeCart.MODELS.figures.cart;

  test("keeps every model when the withers height is free", (): void => {
    assert.equal(fitCartModels(carts, { kind: "cart" }), carts);
    assert.equal(fitCartModels(undefined, { kind: "cart", withersHeight: 1.5 }), undefined);
  });

  test("keeps a model whose horses' range admits the height, and one stating no range", (): void => {
    // The multi-use cart takes 58 to 67 in horses; the gig states none.
    assert.deepEqual(Object.keys(fitCartModels(carts, { kind: "cart", withersHeight: 1.6 }) ?? {}), [
      "multiUse",
      "dennettGig",
    ]);
  });

  test("drops a model whose range excludes the height", (): void => {
    assert.deepEqual(Object.keys(fitCartModels(carts, { kind: "cart", withersHeight: 1.75 }) ?? {}), ["dennettGig"]);
  });
});
