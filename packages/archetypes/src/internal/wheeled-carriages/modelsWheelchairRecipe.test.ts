import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { modelsWheelchairRecipe } from "./modelsWheelchairRecipe";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("modelsWheelchairRecipe", (): void => {
  const models = modelsWheelchairRecipe("selfPropelled", 24);

  test("keys a model per sheet row and seat width as series, seat and caster", (): void => {
    assert.ok("ergo3-410-7" in models && "ergo3-510-7" in models && "ergo2-460-7" in models);
  });

  test("reads a row's millimetres as metres, its inches as metres and its mass as kilograms", (): void => {
    const chair = models["ergo3-410-7"];
    assert.ok(chair !== undefined, "the row is read");
    near(chair.seatWidth, 0.41);
    near(chair.seatDepth, 0.435);
    near(chair.seatHeight, 0.485);
    near(chair.backAngle, 20);
    near(chair.width, 0.595);
    near(chair.wheelDiameter, 24 * 0.0254);
    near(chair.casterDiameter, 7 * 0.0254);
    near(chair.mass, 14);
  });

  test("states a length only where the row gives one figure, not a range", (): void => {
    assert.equal(models["ergo3-410-7"]?.length, undefined);
    near(models["sErgo125-400-7"]?.length, 1);
  });
});
