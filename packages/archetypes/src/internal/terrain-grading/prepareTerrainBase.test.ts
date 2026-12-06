import type { IAutoMovieEnvironmentModule, IAutoMovieTerrainRecipe, IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTerrainBase } from "./prepareTerrainBase";

function context(seed: number): IAutoMovieEnvironmentModule.IContext {
  const frame: IAutoMovieTransform = { translation: { x: 10, y: 2, z: 20 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
  return { id: "terrain", seed, frame, anchor: (): IAutoMovieTransform => frame };
}
const SIZE: IAutoMovieTerrainRecipe.ISize = { width: 50, depth: 50 };

test("defaults to a level rule at the parcel's height plus the relief's", (): void => {
  const level = prepareTerrainBase(context(1), { size: SIZE });
  assert.deepEqual(level.rule, { kind: "constant", value: 2 });
  assert.equal(level.pitch, Infinity);
  assert.equal(level.sample({ x: 33, z: 44 }), 2);
  assert.deepEqual(prepareTerrainBase(context(1), { size: SIZE, relief: { kind: "level", height: 1 } }).rule, { kind: "constant", value: 3 });
});

test("anchors a planar slope's world rule at the parcel's origin", (): void => {
  const plane = prepareTerrainBase(context(1), { size: SIZE, relief: { kind: "plane", slope: { risePerX: 0.1, risePerZ: -0.05 } } });
  assert.equal(plane.pitch, Infinity);
  assert.ok(Math.abs(plane.sample({ x: 10, z: 20 }) - 2) <= 1e-12);
  // 10 m along X rises 1 m; 10 m along Z falls 0.5 m.
  assert.ok(Math.abs(plane.sample({ x: 20, z: 30 }) - (2 + 1 - 0.5)) <= 1e-12);
});

test("rolls a seeded relief within its amplitude, sampled eight times per wavelength", (): void => {
  const recipe: IAutoMovieTerrainRecipe = { size: SIZE, relief: { kind: "rolling", amplitude: 0.5, wavelength: 16 } };
  const rolling = prepareTerrainBase(context(7), recipe);
  assert.equal(rolling.rule, undefined);
  assert.equal(rolling.pitch, 2);
  const again = prepareTerrainBase(context(7), recipe);
  for (const [x, z] of [
    [12, 21],
    [30, 45],
    [55, 60],
  ]) {
    const point = { x: x ?? NaN, z: z ?? NaN };
    const height: number = rolling.sample(point);
    assert.ok(Math.abs(height - 2) <= 0.5, `${height}`);
    assert.equal(again.sample(point), height);
  }
});

test("refuses a rolling relief without a positive amplitude and wavelength", (): void => {
  const reliefs: IAutoMovieTerrainRecipe.IRelief[] = [
    { kind: "rolling", amplitude: 0, wavelength: 16 },
    { kind: "rolling", amplitude: 0.5, wavelength: 0 },
  ];
  for (const relief of reliefs) assert.throws(() => prepareTerrainBase(context(1), { size: SIZE, relief }), /positive rolling amplitude and wavelength/);
});
