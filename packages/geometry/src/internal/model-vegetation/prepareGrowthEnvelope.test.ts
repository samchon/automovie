import type { IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { formsMesh } from "../model-form/formsMesh";
import { modelForms } from "../model-form/modelForms";
import { windingShell } from "../test/model/windingShell";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";
import { prepareGrowthEnvelope } from "./prepareGrowthEnvelope";

function envelope(shape: IAutoMovieModelShape): IGrowthEnvelope {
  const built = modelForms({ shape, physical: false });
  assert.ok(built.success, JSON.stringify(built));
  return prepareGrowthEnvelope(formsMesh(built.value));
}

const origin = { x: 0, y: 0, z: 0 };
const near = (value: number | null, expected: number): boolean => value !== null && Math.abs(value - expected) < 1e-9;

test("a closed growth envelope omits the moment copy and retains boundary points", () => {
  const prepare = (unbalanced: boolean): { readonly reads: number; readonly floats: number } => {
    const { mesh, reads } = windingShell(unbalanced);
    const OriginalFloat64 = globalThis.Float64Array;
    let floats: number = 0;
    globalThis.Float64Array = new Proxy(OriginalFloat64, {
      construct(target, args, newTarget) {
        const built = Reflect.construct(target, args, newTarget) as Float64Array;
        floats += built.length;
        return built;
      },
    });
    let contains: IGrowthEnvelope["contains"];
    try {
      ({ contains } = prepareGrowthEnvelope(mesh));
    } finally {
      globalThis.Float64Array = OriginalFloat64;
    }
    const prepared = reads();
    assert.ok(contains({ x: 0.125, y: 0.25, z: 0 }));
    if (!unbalanced) {
      assert.ok(contains({ x: 6.5, y: 0.5, z: 0.5 }));
      assert.ok(!contains({ x: 4.5, y: 0.5, z: 0.5 }));
    }
    assert.equal(reads(), prepared);
    return { reads: prepared, floats };
  };
  const open = prepare(true);
  const closed = prepare(false);
  // Both shells read mesh.positions once during preparation; only the open shell allocates FWN moment/position buffers.
  assert.equal(open.reads, closed.reads);
  assert.ok(open.floats - closed.floats >= 2 * 3 * 24, `open=${open.floats}, closed=${closed.floats}`);
});

test("contains the inside of a closed form and refuses beyond it", (): void => {
  const { contains } = envelope({ type: "box", width: 2, height: 4, depth: 2 });
  assert.equal(contains(origin), true);
  assert.equal(contains({ x: 0.9, y: 1.9, z: -0.9 }), true);
  assert.equal(contains({ x: 1.1, y: 0, z: 0 }), false);
  assert.equal(contains({ x: 0, y: -2.1, z: 0 }), false);
});

test("ends a section at the first face it leaves through", (): void => {
  const { exit } = envelope({ type: "box", width: 2, height: 3, depth: 2 });
  assert.ok(near(exit(origin, { x: 0, y: 2, z: 0 }), 0.75));
  // Along (6, 8, 0.1) the x face is a sixth of the way, the y face at 1.5 / 8.
  assert.ok(near(exit(origin, { x: 6, y: 8, z: 0.1 }), 1 / 6));
  assert.equal(exit(origin, { x: 0, y: 1, z: 0 }), null);
  // One that begins outside, or on the surface and goes out, is left at once.
  assert.equal(exit({ x: 5, y: 0, z: 0 }, { x: 6, y: 0, z: 0 }), 0);
  assert.ok(near(exit({ x: 0.2, y: 1.5, z: 0 }, { x: 0.2, y: 2, z: 0 }), 0));
});

test("ends it in the notch of a form that is not convex", (): void => {
  // An L whose notch lies over x > 0, y > 0.
  const { exit } = envelope({ type: "extrusion", depth: 2, outer: [
    { x: -2, y: -2 }, { x: 2, y: -2 }, { x: 2, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 2 }, { x: -2, y: 2 }] });
  assert.ok(near(exit({ x: -1, y: 1, z: 0 }, { x: 3, y: 1, z: 0 }), 0.25));
  assert.equal(exit({ x: -1, y: -1, z: 0 }, { x: 1.5, y: -1, z: 0 }), null);
});
