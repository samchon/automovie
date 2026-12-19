import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelValueHeld } from "./IModelValueHeld";
import { ModelTable } from "./ModelTable";
import { hashModelValue } from "./hashModelValue";
import { sameModelValue } from "./sameModelValue";

describe("ModelTable", (): void => {
  it("compares records by the keys that hold a value, in any order", (): void => {
    const left = { a: 1, b: [2, { c: "d" }], e: undefined };
    const right = { b: [2, { c: "d" }], a: 1 };
    assert.ok(sameModelValue(left, right));
    assert.equal(hashModelValue(left), hashModelValue(right));
    assert.ok(!sameModelValue(left, { ...right, b: [2, { c: "e" }] }));
    assert.ok(!sameModelValue([1, 2], [1, 2, 3]));
    assert.ok(!sameModelValue({ a: 1 }, [1]));
  });

  it("tells -0 from 0 and NaN from nothing else, as Object.is does", (): void => {
    assert.ok(!sameModelValue({ x: -0 }, { x: 0 }));
    assert.notEqual(hashModelValue({ x: -0 }), hashModelValue({ x: 0 }));
    assert.ok(sameModelValue({ x: Number.NaN }, { x: Number.NaN }));
    assert.equal(
      hashModelValue({ x: Number.NaN }),
      hashModelValue({ x: Number.NaN }),
    );
  });

  it("compares anything that is no plain record or list by identity", (): void => {
    const map: Map<string, number> = new Map([["a", 1]]);
    assert.ok(sameModelValue({ map }, { map }));
    assert.ok(!sameModelValue({ map }, { map: new Map([["a", 1]]) }));
    assert.equal(
      hashModelValue({ map }),
      hashModelValue({ map: new Map([["b", 2]]) }),
    );
  });

  it("compares a record that holds an object by that object, at any depth", (): void => {
    const held: IModelValueHeld.Reader = (record) =>
      record.type === "held"
        ? { self: record.self as object, label: String(record.label) }
        : undefined;
    const one: object = {};
    const holding = (self: object, extra: number = 0) => ({
      type: "held",
      self,
      label: "cup",
      extra,
    });
    assert.ok(sameModelValue([holding(one)], [holding(one, 1)], held));
    assert.equal(
      hashModelValue([holding(one)], held),
      hashModelValue([holding(one, 1)], held),
    );
    assert.ok(!sameModelValue(holding(one), holding({}), held));
    assert.equal(
      hashModelValue(holding(one), held),
      hashModelValue(holding({}), held),
    );
    assert.ok(!sameModelValue(holding(one), { ...holding(one), type: "plain" }, held));
    // Without the reader, the same records are compared by their fields.
    assert.ok(!sameModelValue(holding(one), holding(one, 1)));

    const table: ModelTable<string> = new ModelTable(held);
    table.set({ content: holding(one) }, "first");
    table.set({ content: holding(one, 2) }, "again");
    assert.equal(table.size, 1);
    assert.equal(table.get({ content: holding(one) }), "again");
    assert.equal(table.has({ content: holding({}) }), false);
  });

  it("holds one value per structure and drops it by an equal key", (): void => {
    const table: ModelTable<number> = new ModelTable();
    table.set({ part: "leg", align: { y: "min" } }, 0);
    table.set({ align: { y: "min" }, part: "leg" }, 0.4);
    assert.equal(table.size, 1);
    assert.equal(table.get({ part: "leg", align: { y: "min" } }), 0.4);
    assert.equal(table.has({ part: "leg", align: { y: "max" } }), false);
    assert.equal(table.delete({ align: { y: "min" }, part: "leg" }), true);
    assert.equal(table.size, 0);
    assert.equal(table.delete({ part: "leg" }), false);
  });
});
