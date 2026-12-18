import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelForm } from "./IModelForm";
import { keyModelShape } from "./keyModelShape";
import { measureModelFormCost } from "./measureModelFormCost";
import { ModelFormCache } from "./ModelFormCache";

describe("modelFormCache", () => {
  test("skips an entry over capacity and never replaces one content key", () => {
    const cache = new ModelFormCache(1);
    cache.set("large", form(1));
    assert.equal(cache.has("large"), false);

    const enough = new ModelFormCache(1_000);
    enough.set("shape", form(1));
    const cost: number = enough.costSize;
    enough.set("shape", form(100));
    assert.equal(enough.costSize, cost);
  });

  test("a full cache skips a new entry rather than dropping a live one", () => {
    const probe = new ModelFormCache(10_000);
    probe.set("small", form(1));
    const small: number = probe.costSize;
    probe.set("large", form(20));
    const large: number = probe.costSize - small;

    const cache = new ModelFormCache(small + large - 1);
    cache.set("small", form(1));
    cache.set("large", form(20));
    assert.equal(cache.has("small"), true);
    assert.equal(cache.has("large"), false);
  });

  test("trims the least used entry, then the earliest inserted one", () => {
    const cache = new ModelFormCache(10_000);
    cache.set("small", form(1));
    cache.set("large", form(200));
    cache.get("small");
    cache.setCostCapacity(cache.costSize - 1);
    assert.equal(cache.has("small"), true);
    assert.equal(cache.has("large"), false);

    const ties = new ModelFormCache(10_000);
    ties.set("first", form(10));
    ties.set("second", form(10));
    ties.setCostCapacity(ties.costSize - 1);
    assert.equal(ties.has("first"), false);
    assert.equal(ties.has("second"), true);
  });

  test("charges only deterministic geometric payload bytes and no key metadata", () => {
    const payload: IModelForm = form(1);
    const cost: number = measureModelFormCost(payload);
    assert.equal(cost, measureModelFormCost(payload));
    assert.ok(cost > 0);
    assert.equal(cost % Float64Array.BYTES_PER_ELEMENT, 0);

    // Booleans, strings, object keys and nullish metadata are control/schema
    // metadata: they do not change the geometric payload byte count.
    const flagged: IModelForm = structuredClone(payload);
    const solid = flagged.solids[0] as unknown as {
      round: boolean;
      label: string;
    };
    solid.round = true;
    solid.label = "a much longer control label";
    const extended: IModelForm = {
      ...flagged,
      loose: [0],
      stem: {
        length: 1,
        radius: 0.02,
        tip: 0.01,
        leaves: 1,
        stiffness: 10,
        density: 1,
        damping: 0.1,
      },
    };
    assert.equal(measureModelFormCost(extended), cost);

    const cache = new ModelFormCache(10_000);
    cache.set("shape", payload);
    assert.equal(cache.costSize, cost);
    cache.set("a-much-longer-content-key", form(1));
    assert.equal(cache.costSize, 2 * cost);

    const typed: IModelForm = structuredClone(payload);
    const mesh = (typed.solids[0] as unknown as {
      geometry: { mesh: { positions: number[]; indices: Int32Array | null } };
    }).geometry.mesh;
    mesh.indices = Int32Array.from([0, 1, 2]);
    assert.equal(
      measureModelFormCost(typed),
      cost + 3 * Int32Array.BYTES_PER_ELEMENT,
    );
  });

  test("gives booleans and control records zero cost while their key differs", () => {
    const plain: IModelForm = form(1);
    const cost: number = measureModelFormCost(plain);
    const original = plain as unknown as { flagged?: boolean };
    original.flagged = false;
    assert.equal(measureModelFormCost(plain), cost);
    original.flagged = true;
    assert.equal(measureModelFormCost(plain), cost);
    assert.notEqual(
      keyModelShape({ shape: "strut", flagged: false }),
      keyModelShape({ shape: "strut", flagged: true }),
    );
  });

  test("refuses a variable-width bigint instead of miscounting it", () => {
    const payload: IModelForm = form(1);
    (payload.solids[0] as unknown as { volume: bigint }).volume = 1n;
    assert.throws(() => measureModelFormCost(payload), /bigint/);
  });

  test("behavior-affecting booleans remain part of the content key", () => {
    assert.notEqual(
      keyModelShape({ shape: "strut", round: false }),
      keyModelShape({ shape: "strut", round: true }),
    );
  });

  test("admits only a nonnegative safe-integer capacity", () => {
    for (const capacity of [-1, 0.5, Number.POSITIVE_INFINITY])
      assert.throws(() => new ModelFormCache(capacity), /capacity/);
  });
});

function form(vertices: number): IModelForm {
  return {
    solids: [
      {
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Array(3 * vertices).fill(0),
            normals: null,
            uvs: null,
            indices: null,
            skin: null,
          },
        },
        cell: null,
        local: ORIGIN,
        volume: 1,
        centroid: { x: 0, y: 0, z: 0 },
        unit: { x: 1, y: 1, z: 1 },
        inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    ],
    drawn: null,
    surface: null,
    nested: null,
  };
}

const ORIGIN = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} as const;
