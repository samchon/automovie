import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { prepareGroomingPropDraw } from "./prepareGroomingPropDraw";

const INCH: number = 0.0254;

function refusedOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === axis;
}

describe("prepareGroomingPropDraw", (): void => {
  test("takes a tube's width from its Alltub diameter and draws its length in that diameter's own range", (): void => {
    for (let seed: number = 0; seed < 20; seed++) {
      const { d } = prepareGroomingPropDraw("tube", { model: "alltub22" }, seed);
      assert.equal(d.width, 0.022);
      const length: number = d.length ?? Number.NaN;
      assert.ok(length >= 0.075 - 1e-12 && length <= 0.125 + 1e-12, `length ${length}`);
    }
  });

  test("checks an author's tube length in the selected diameter's range", (): void => {
    assert.equal(prepareGroomingPropDraw("tube", { model: "alltub25", length: 0.14 }, 1).d.length, 0.14);
    assert.throws((): unknown => prepareGroomingPropDraw("tube", { model: "alltub22", length: 0.14 }, 1), refusedOn("length"));
  });

  test("takes a razor's length and mass together from the selected model", (): void => {
    const { d } = prepareGroomingPropDraw("razor", { model: "gilletteMach3" }, 5);
    assert.ok(Math.abs((d.length ?? 0) - 5.4 * INCH) <= 1e-12);
    assert.equal(d.mass, 0.035);
    assert.equal(prepareGroomingPropDraw("razor", { model: "edwinJagger" }, 5).d.length, 0.129);
  });

  test("refuses a comb outside its read width band", (): void => {
    assert.throws((): unknown => prepareGroomingPropDraw("comb", { width: 0.03 }, 2), refusedOn("width"));
  });
});
