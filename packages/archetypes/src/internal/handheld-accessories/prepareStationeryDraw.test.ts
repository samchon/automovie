import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { prepareStationeryDraw } from "./prepareStationeryDraw";

describe("prepareStationeryDraw", (): void => {
  test("takes a clipboard whole from Esselte's read model", (): void => {
    assert.deepEqual(prepareStationeryDraw("clipboard", { model: "604037" }, 2).d, {
      width: 0.232,
      length: 0.349,
      thickness: 0.003,
      mass: 0.19,
    });
  });

  test("draws a sheet between A4 and US Letter and refuses a 0.3 m wide one", (): void => {
    for (let seed: number = 0; seed < 10; seed++) {
      const { d } = prepareStationeryDraw("paper", {}, seed);
      const width: number = d.width ?? Number.NaN;
      const length: number = d.length ?? Number.NaN;
      assert.ok(width >= 0.21 - 1e-12 && width <= 0.216 + 1e-12, `width ${width}`);
      assert.ok(length >= 0.279 - 1e-12 && length <= 0.297 + 1e-12, `length ${length}`);
    }
    assert.throws(
      (): unknown => prepareStationeryDraw("paper", { width: 0.3 }, 1),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.axis === "width",
    );
  });

  test("names each kind for display", (): void => {
    for (const [kind, name] of [
      ["paper", "sheet of paper"],
      ["map", "folded map"],
      ["pen", "pen"],
    ] satisfies ["paper" | "map" | "pen", string][]) {
      const { builder } = prepareStationeryDraw(kind, {}, 0);
      builder.box("body", { x: 0.1, y: 0.01, z: 0.1 }, { x: 0, y: 0.005, z: 0 });
      assert.equal(builder.build(0.01).name, name);
    }
  });
});
