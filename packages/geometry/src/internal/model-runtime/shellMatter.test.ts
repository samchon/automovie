import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { shellMatter } from "./shellMatter";

test("a sphere and a cube keep the exact difference at thin and thick walls", (): void => {
  const radius = 0.3;
  const side = 1;
  for (const wall of [1e-6, 0.01, 0.2]) {
    const inner: number = radius - wall;
    // The difference of cubes factored by the wall loses no digits to cancellation.
    const ball = shellMatter(primitiveForm({ type: "sphere", radius }), wall, "ball");
    const ballVolume: number = 4 * Math.PI / 3 * wall * (radius * radius + radius * inner + inner * inner);
    const cube = shellMatter(primitiveForm({ type: "box", width: side, height: side, depth: side }), wall, "cube");
    const cubeVolume: number = 6 * side * side * wall - 12 * side * wall * wall + 8 * wall * wall * wall;
    for (const [matter, expected, outer] of [
      [ball, ballVolume, 4 * Math.PI / 3 * radius * radius * radius],
      [cube, cubeVolume, side * side * side],
    ] as const) {
      // The reader subtracts two whole volumes, so their roundings remain.
      assert.ok(Math.abs(matter.volume - expected) <= 16 * Number.EPSILON * outer, `${matter.volume} is not ${expected}`);
      assert.ok(matter.centroid.x === 0 && matter.centroid.y === 0 && matter.centroid.z === 0);
    }
  }
  assert.throws(() => shellMatter(primitiveForm({ type: "sphere", radius }), radius, "ball"), /fills the hollow part ball/);
  assert.throws(
    () => shellMatter(primitiveForm({ type: "box", width: side, height: side, depth: side }), side / 2, "cube"),
    /fills the hollow part cube/,
  );
});


test("the inside of a hollow cone or cylinder is weighed without its hull", (): void => {
  for (const type of ["cone", "cylinder"] as const) {
    const form: IModelForm = primitiveForm({ type, radius: 0.3, height: 0.4 });
    let reads = 0;
    const { volume } = shellMatter({
      ...form,
      get solid() {
        ++reads;
        return form.solid;
      },
    }, 0.01, type);
    assert.equal(reads, 0);
    // The cone of 3 to 4 to 5 holds a ball of radius 0.15, about whose middle it shrinks.
    const share: number = 1 - 0.01 / 0.15;
    const expected: number = Math.PI * (type === "cone" ? 0.09 * 0.4 / 3 * (1 - share * share * share)
      : 0.09 * 0.4 - 0.29 * 0.29 * 0.38);
    assert.ok(Math.abs(volume - expected) <= 1e-12, `${volume} is not ${expected}`);
  }
});
