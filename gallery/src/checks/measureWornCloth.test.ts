import { nclose } from "@automovie/config";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureWornCloth } from "./measureWornCloth";

const COLUMNS = 3;
const ROWS = 9;
const STEP = 0.025;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A strip 0.05 m wide and 0.2 m long, open at both ends. */
const strip: measureWornCloth.Topology = {
  flat: grid((x, y) => ({ x, y })),
  panels: grid(() => "leg"),
  particles: grid((_x, _y, i) => i),
  indices: Array.from({ length: (COLUMNS - 1) * (ROWS - 1) }, (_, cell) => {
    const i = Math.floor(cell / (COLUMNS - 1)) * COLUMNS + cell % (COLUMNS - 1);
    return [i, i + 1, i + COLUMNS, i + 1, i + COLUMNS + 1, i + COLUMNS];
  }).flat(),
  rims: [
    { particles: [0, 1, 2], names: ["cuff", "cuff", "side"] },
    { particles: [24, 25, 26], names: ["waist", "waist", "side"] },
  ],
};
const hanging = worn((x, y) => [x, y, 0]);
const whole = { panel: "leg", height: 0.1, reach: 1 } as const;
const inspect = measureWornCloth.prepare(strip);

test("hanging cloth keeps its length, area and height", (): void => {
  assert(nclose(inspect.extension(hanging), 0, 1e-12));
  assert(nclose(inspect.drop(hanging, "waist", "cuff"), 1, 1e-12));
  assert(inspect.rise(hanging, "waist") < 0);
  const { span, area } = inspect.fold(hanging, whole);
  assert(nclose(span, 1, 1e-12));
  assert(nclose(area, 1, 1e-12));
});

test("stretched cloth reads its pull in any direction", (): void => {
  const pulled = worn((x, y) => [x, 1.2 * y, 0]);
  assert(nclose(inspect.extension(pulled), 0.2, 1e-12));
  const turn = Math.SQRT1_2;
  const bias = worn((x, y) => {
    const a = 1.2 * turn * (x + y);
    const b = turn * (y - x);
    return [turn * (a - b), turn * (a + b), 0];
  });
  assert(nclose(inspect.extension(bias), 0.2, 1e-12));
});

test("a fold keeps its area over a short span, and shrunk cloth loses it", (): void => {
  const folded = worn((x, y) => [x, Math.min(y, 0.2 - y), y > 0.1 ? 0.001 : 0]);
  const fold = inspect.fold(folded, whole);
  assert(fold.span < 0.1);
  assert(fold.area > 0.99);
  const shrunk = inspect.fold(worn((x, y) => [x, y / 2, 0]), whole);
  assert(nclose(shrunk.span, 0.5, 1e-12));
  assert(nclose(shrunk.area, 0.5, 1e-12));
});

test("lifted cuffs and cloth above the waist are seen", (): void => {
  const lifted = worn((x, y) => [x, 0.1 + y / 2, 0]);
  assert(nclose(inspect.drop(lifted, "waist", "cuff"), 0.5, 1e-12));
  assert(inspect.rise(worn((x, y) => [x, -y, 0]), "waist") > 0);
});

test("a thread crossing a body between its ends is inside it", (): void => {
  const ball: IAutoMoviePhysicalShape = {
    id: "ball", kind: "sphere", radius: 0.005, material: "skin",
    transform: { position: { x: 0.0125, y: 0.1, z: 0 }, rotation: IDENTITY },
  };
  const pose = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  assert(nclose(inspect.clearance(hanging, [{ pose, shapes: [ball] }]), -0.005, 1e-9));
  assert.equal(inspect.clearance(worn((x, y) => [x, y, 0.1]), [{ pose, shapes: [ball] }]), Infinity);
});

function grid<T>(make: (x: number, y: number, i: number) => T): T[] {
  return Array.from({ length: COLUMNS * ROWS }, (_, i) =>
    make(i % COLUMNS * STEP, Math.floor(i / COLUMNS) * STEP, i));
}

function worn(at: (x: number, y: number) => readonly [number, number, number]): number[] {
  return grid((x, y) => at(x, y)).flat();
}
