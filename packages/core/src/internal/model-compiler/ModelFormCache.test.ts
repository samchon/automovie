import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelForm } from "./IModelForm";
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
    const cache = new ModelFormCache(10_000);
    cache.set({ shape: "strut", flagged: false }, plain);
    assert.equal(cache.has({ shape: "strut", flagged: true }), false);
  });

  test("refuses a variable-width bigint instead of miscounting it", () => {
    const payload: IModelForm = form(1);
    (payload.solids[0] as unknown as { volume: bigint }).volume = 1n;
    assert.throws(() => measureModelFormCost(payload), /bigint/);
  });

  test("behavior-affecting booleans remain part of the content key", () => {
    const cache = new ModelFormCache(10_000);
    cache.set({ shape: "strut", round: false }, form(1));
    assert.equal(cache.has({ shape: "strut", round: true }), false);
    assert.equal(cache.has({ shape: "strut", round: false }), true);
  });

  test("keys by structure, whatever order a record lists its fields in", () => {
    const cache = new ModelFormCache(10_000);
    const held: IModelForm = form(1);
    cache.set({ type: "box", width: 0.2, depth: 0.4 }, held);
    assert.equal(cache.get({ depth: 0.4, width: 0.2, type: "box" }), held);
    assert.equal(
      cache.get({ type: "box", width: 0.2, depth: 0.4, height: undefined }),
      held,
    );
    assert.equal(cache.has({ type: "box", width: 0.2 }), false);
    assert.equal(cache.has([{ type: "box", width: 0.2, depth: 0.4 }]), false);
    cache.set({ width: 0.2, depth: 0.4, type: "box" }, form(2));
    assert.equal(cache.size, 1);
    assert.equal(cache.get({ type: "box", width: 0.2, depth: 0.4 }), held);
  });

  test("reuse computes once per equal key and stores no refused form", () => {
    const cache = new ModelFormCache(10_000);
    let computed: number = 0;
    const make = (): IModelForm => {
      ++computed;
      return form(1);
    };
    const first: IModelForm = cache.reuse({ shape: "box", size: [1, 2] }, make);
    assert.equal(cache.reuse({ size: [1, 2], shape: "box" }, make), first);
    assert.equal(computed, 1);
    assert.notEqual(cache.reuse({ shape: "box", size: [2, 1] }, make), first);
    assert.equal(computed, 2);
    assert.equal(cache.reuse({ shape: "nested" }, () => null), null);
    assert.equal(cache.has({ shape: "nested" }), false);
    assert.equal(cache.size, 2);
  });

  test("admits only a nonnegative safe-integer capacity and leaves state unchanged on refusal", () => {
    for (const capacity of [
      -1,
      0.5,
      NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ])
      assert.throws(() => new ModelFormCache(capacity), /capacity/);

    const cache = new ModelFormCache(10_000);
    const one: IModelForm = form(1);
    cache.set("one", one);
    const beforeCost: number = cache.costSize;
    const beforeCapacity: number = cache.costCapacity;
    assert.throws(() => cache.setCostCapacity(-1), /capacity/);
    assert.equal(cache.costCapacity, beforeCapacity);
    assert.equal(cache.costSize, beforeCost);
    assert.equal(cache.get("one"), one);
  });

  test("limit boundaries accept cost equal to capacity and refuse it one byte over", () => {
    const payload: IModelForm = form(1);
    const cost: number = measureModelFormCost(payload);
    const exact = new ModelFormCache(cost);
    exact.set("shape", payload);
    assert.equal(exact.has("shape"), true);
    assert.equal(exact.costSize, cost);
    const short = new ModelFormCache(cost - 1);
    short.set("shape", payload);
    assert.equal(short.has("shape"), false);
    assert.equal(short.costSize, 0);
  });

  test("stores the original form for an existing key and rejects oversized forms without mutation", () => {
    const cache = new ModelFormCache(10_000);
    const original: IModelForm = form(1);
    const replacement: IModelForm = form(100);
    cache.set("shape", original);
    const originalCost: number = measureModelFormCost(original);
    cache.set("shape", replacement);
    assert.equal(cache.get("shape"), original);
    assert.equal(cache.costSize, originalCost);
    assert.equal(cache.has("shape"), true);

    const refused = new ModelFormCache(originalCost);
    refused.set("shape", original);
    const ref = refused.get("shape");
    assert.equal(ref, original);
    refused.set("other", replacement);
    assert.equal(refused.has("other"), false);
    assert.equal(refused.get("shape"), original);
    assert.equal(refused.costSize, originalCost);
  });

  test("raises access priority and ties evict earliest insertion", () => {
    const one: IModelForm = form(1);
    const cost: number = measureModelFormCost(one);
    const cache = new ModelFormCache(3 * cost);
    cache.set("a", one);
    cache.set("b", one);
    cache.set("c", one);
    cache.get("a");
    cache.get("b");
    cache.get("b");
    cache.setCostCapacity(3 * cost - 1);
    assert.equal(cache.has("c"), false);
    assert.equal(cache.has("a"), true);
    assert.equal(cache.has("b"), true);
    cache.setCostCapacity(2 * cost - 1);
    assert.equal(cache.has("a"), false);
    assert.equal(cache.has("b"), true);
    assert.equal(cache.costSize, cost);

    const ties = new ModelFormCache(2 * cost);
    ties.set("first", one);
    ties.set("second", one);
    ties.setCostCapacity(2 * cost - 1);
    assert.equal(ties.has("first"), false);
    assert.equal(ties.has("second"), true);
  });

  test("deletes, clears and reopens capacity consistently", () => {
    const one: IModelForm = form(1);
    const other: IModelForm = form(2);
    const cache = new ModelFormCache(10_000);
    cache.set("one", one);
    assert.equal(cache.delete("missing"), false);
    assert.equal(cache.costSize, measureModelFormCost(one));
    assert.equal(cache.delete("one"), true);
    assert.equal(cache.has("one"), false);
    assert.equal(cache.costSize, 0);
    cache.set("two", other);
    cache.clear();
    assert.equal(cache.size, 0);
    assert.equal(cache.costSize, 0);
    cache.set("again", one);
    assert.equal(cache.has("again"), true);

    const tight = new ModelFormCache(measureModelFormCost(one));
    tight.set("one", one);
    tight.setCostCapacity(0);
    assert.equal(tight.size, 0);
    assert.equal(tight.costSize, 0);
    tight.set("one", one);
    assert.equal(tight.has("one"), false);
    tight.setCostCapacity(measureModelFormCost(one));
    tight.set("one", one);
    assert.equal(tight.has("one"), true);
  });

  test("measures every sized form field and excludes control capabilities and records", () => {
    const base: IModelForm = form(1);
    const baseCost: number = measureModelFormCost(base);
    assert.equal(measureModelFormCost(form(2)) - baseCost, 3 * 8);

    const shared: IModelForm = {
      ...base,
      solids: [base.solids[0]!, base.solids[0]!],
    };
    assert.equal(measureModelFormCost(shared), baseCost);

    const withDrawn: IModelForm = {
      ...base,
      drawn: {
        type: "mesh",
        mesh: {
          positions: [1, 2, 3],
          normals: null,
          uvs: null,
          indices: null,
          skin: null,
        },
      },
    };
    assert.equal(measureModelFormCost(withDrawn), baseCost + 3 * 8);
    assert.equal(
      measureModelFormCost({ ...base, run: 2, radius: 0.5 }),
      baseCost + 2 * 8,
    );

    const cycle: { x: number; self?: object } = { x: 1 };
    cycle.self = cycle;
    const growth: IModelForm = {
      ...base,
      growth: {
        limbs: [cycle as never],
        scale: 2,
      },
    };
    assert.equal(measureModelFormCost(growth), baseCost + 2 * 8);

    const nestedContext = new Map([["unused", form(100)]]);
    const nested: IModelForm = {
      ...base,
      nested: {
        model: { marker: 1 } as never,
        context: { forms: nestedContext } as never,
        contacts: { marker: 2 } as never,
        bodies: [{ marker: 3 }] as never,
      },
    };
    assert.equal(measureModelFormCost(nested), baseCost + 3 * 8);

    const capabilities: IModelForm = {
      ...base,
      surface: () => {
        throw new Error("must not be called");
      },
      station: () => {
        throw new Error("must not be called");
      },
      limb: () => {
        throw new Error("must not be called");
      },
    };
    assert.equal(measureModelFormCost(capabilities), baseCost);

    const twoPlain: IModelForm = {
      ...base,
      solids: [
        {
          ...base.solids[0]!,
          extra: [1, 2],
        } as never,
      ],
    };
    const fourFloat32: IModelForm = {
      ...base,
      solids: [
        {
          ...base.solids[0]!,
          extra: Float32Array.from([1, 2, 3, 4]),
        } as never,
      ],
    };
    assert.equal(measureModelFormCost(twoPlain), baseCost + 2 * 8);
    assert.equal(measureModelFormCost(fourFloat32), baseCost + 2 * 8);
  });

  test("refuses unsupported payload values before changing cache state", () => {
    const values: Array<[unknown, RegExp]> = [
      [1n, /bigint/],
      [Symbol("x"), /symbol/],
      [() => 1, /function/],
      [new DataView(new ArrayBuffer(8)), /DataView/],
      [new ArrayBuffer(8), /ArrayBuffer/],
      [new BigInt64Array(1), /bigint/],
      [new BigUint64Array(1), /bigint/],
    ];
    for (const [value, message] of values) {
      const bad: IModelForm = {
        ...form(1),
        solids: [
          {
            ...form(1).solids[0]!,
            unsupported: value,
          } as never,
        ],
      };
      assert.throws(() => measureModelFormCost(bad), message);

      const cache = new ModelFormCache(10_000);
      const good: IModelForm = form(1);
      cache.set("good", good);
      const cost: number = cache.costSize;
      assert.throws(() => cache.set("bad", bad), message);
      assert.equal(cache.has("bad"), false);
      assert.equal(cache.get("good"), good);
      assert.equal(cache.costSize, cost);
    }
  });

  test("distinguishes signed zero, non-finite values and boolean content keys", () => {
    const pairs: Array<[unknown, unknown]> = [
      [0, -0],
      [NaN, Number.POSITIVE_INFINITY],
      [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
      [null, "null"],
      [false, true],
      [1, "1"],
    ];
    for (const [left, right] of pairs) {
      const cache = new ModelFormCache(10_000);
      cache.set({ value: left }, form(1));
      assert.equal(cache.has({ value: left }), true, String(left));
      assert.equal(cache.has({ value: right }), false, String(right));
    }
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
