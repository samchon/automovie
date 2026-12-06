import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { fitCartHarness } from "./fitCartHarness";

/**
 * A horse cart's drawn figures with the withers and clearance fixed, after the
 * harness fit; a named shaft is read from the multi-use cart's shafts first.
 */
function fitted(fixed: Partial<Record<AutoMovieArchetypeCart.Dimension, number>>, shaft?: AutoMovieArchetypeCart.Shaft) {
  const draw = new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCart.Dimension>(
    "cart",
    AutoMovieArchetypeCart.UNITS,
    1,
    fixed,
  );
  if (shaft !== undefined) draw.model("shaft", shaft, AutoMovieArchetypeCart.MODELS.shafts.multiUse);
  draw.dimensions(AutoMovieArchetypeCart.BANDS.cart, AutoMovieArchetypeCart.BANDS);
  fitCartHarness(draw);
  return draw.values;
}

describe("fitCartHarness", (): void => {
  test("reaches the shafts past the horse by exactly the drawn clearance", (): void => {
    const near = fitted({ withersHeight: 1.6, clearance: 0.3 });
    const far = fitted({ withersHeight: 1.6, clearance: 0.45 });
    assert.ok(near.shaftLength !== undefined && far.shaftLength !== undefined, "the shafts are derived");
    assert.ok(Math.abs(far.shaftLength - near.shaftLength - 0.15) < 1e-12);
  });

  test("girths a taller horse more", (): void => {
    // Both withers lie inside the 1.58 to 1.8 m warmblood band.
    const small = fitted({ withersHeight: 1.6, clearance: 0.3 }).girth;
    const tall = fitted({ withersHeight: 1.75, clearance: 0.3 }).girth;
    assert.ok(small !== undefined && tall !== undefined && tall > small, `${tall} m girths more than ${small} m`);
  });

  test("keeps a read shaft's length instead of deriving one", (): void => {
    const length: number | undefined = fitted({ withersHeight: 1.6, clearance: 0.3 }, "in93").shaftLength;
    assert.ok(length !== undefined && Math.abs(length - 93.5 * 0.0254) <= 1e-12, `${length}`);
  });
});
