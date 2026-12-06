import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildStageTokenConstruction } from "./buildStageTokenConstruction";
import { stageTokenSphere } from "./stageTokenSphere";

const INCH: number = 0.0254;
const POUND: number = 0.45359237;

test("sizes a stone as the sphere its drawn mass fills at its drawn specific gravity", (): void => {
  for (const seed of [0, 1, 2, 3]) {
    const stone = buildStageTokenConstruction("stone", {}, seed, (builder, d, model) => stageTokenSphere(builder, d, "stone", model));
    const diameter: number | undefined = stone.dimensions.diameter;
    const gravity: number | undefined = stone.dimensions.gravity;
    assert.ok(diameter !== undefined && gravity !== undefined);
    const filled: number = (1000 * gravity * Math.PI * diameter ** 3) / 6;
    assert.ok(Math.abs(filled - stone.properties.mass) <= 1e-12 * stone.properties.mass, `${seed}`);
  }
});

test("hands a named model's figures to the build in place of drawn ones", (): void => {
  const shot = buildStageTokenConstruction("roundShot", { model: "twelvePounder" }, 2, (builder, d, model) => {
    assert.equal(model, "twelvePounder");
    assert.equal(d.diameter, 4.52 * INCH);
    assert.equal(d.mass, 12.3 * POUND);
    return stageTokenSphere(builder, d, "roundShot", model);
  });
  assert.equal(shot.properties.mass, 12.3 * POUND);
});
