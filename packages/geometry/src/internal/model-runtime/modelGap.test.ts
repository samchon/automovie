import type { IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelRecord } from "./IModelRecord";
import { modelReader } from "./modelReader";
import { prepareModelCores } from "./prepareModelCores";

/** Lay a part `off` metres above the upper face of a tilted board and read their gap. */
function read(shape: IAutoMovieModelShape, off: number) {
  const record = assembleTestModel({
    id: "stack", family: "box", name: "stack", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [
      { id: "board", shape: { type: "box", width: 0.9, height: 0.3, depth: 0.7 } },
      { id: "load", shape },
    ],
    connections: [
      { parent: { part: null, offset: { x: 1.3, y: 0.7 }, turn: { x: 20, z: 33 } }, child: { part: "board" } },
      { parent: { part: "board", align: { y: "max" }, offset: { x: 0.03, y: off } }, child: { part: "load", align: { y: "min" } } },
    ],
    sites: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 12, material: "wood" },
  });
  return modelReader(record, { tables: ["gap"], sites: [] })
    .read({ type: "gap", state: {}, from: ["load"], to: ["board"] });
}

/** The same gap in metres; null when anything is told beside it. */
function laid(shape: IAutoMovieModelShape, off: number): number | null {
  const result = read(shape, off);
  return result.success ? result.value.metres : null;
}

const LOADS: readonly IAutoMovieModelShape[] = [
  { type: "box", width: 0.2, height: 0.1, depth: 0.3 },
  { type: "sphere", radius: 0.08 },
];

describe("modelGap", () => {
  it("reads zero where a part is laid on a tilted face, though both are rounded", () => {
    for (const shape of LOADS) assert.equal(laid(shape, 0), 0);
  });

  it("reads zero where a part enters the face", () => {
    for (const shape of LOADS) assert.equal(laid(shape, -0.01), 0);
  });

  it("reads the distance of a part that stands off the face", () => {
    for (const shape of LOADS) {
      const metres: number | null = laid(shape, 0.001);
      assert.ok(metres !== null && Math.abs(metres - 0.001) < 1e-9, `${metres}`);
    }
  });

  it("does not call a separation contact that the coordinates still resolve", () => {
    // A hundredth of a nanometre is far above the rounding of these coordinates.
    for (const shape of LOADS) {
      const metres: number | null = laid(shape, 1e-11);
      assert.ok(metres !== null && Math.abs(metres - 1e-11) < 1e-14, `${metres}`);
    }
  });

  it("prepares each solid once, however many poses and pairs ask for it", () => {
    let hulls: number = 0;
    const cores = prepareModelCores({
      model: { parts: [{ id: "one" }] } as unknown as IModelRecord["model"],
      solids: {
        get one() {
          ++hulls;
          return [{
            kind: "sphere" as const, id: "one", material: "wood", radius: 0.1,
            transform: { position: { x: 0.3, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }];
        },
      },
    });
    const places: readonly Float64Array[] = [0, 1, 2].map((x) => cores(0, {
      id: "one", transform: { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    } as IModelRecord["model"]["parts"][number])[0]!.place);
    assert.deepEqual(places.map((place) => [...place]), [0, 1, 2].map((x) => [x, 0, 0, 0, 0, 0, 1]));
    assert.equal(hulls, 1);
  });

  it("Place only named model parts and reuse fixed rooms and forms", () => {
    for (const count of [8, 16]) {
      const parts = Array.from({ length: count }, (_, i) => ({
        id: `p_${i}`,
        shape: { type: "box" as const, width: 0.4, height: 0.2, depth: 0.3 },
      }));
      const connections = Array.from({ length: count }, (_, i) => ({
        parent: { part: null, offset: { x: i * 1.0 } },
        child: { part: `p_${i}` },
      }));
      const joints = Array.from({ length: count }, (_, i) => ({
        id: `j_${i}`,
        kind: "slider" as const,
        at: { part: null },
        carries: [`p_${i}`],
        travel: 1,
        reverse: 1,
      }));
      const base: IModelRecord = assembleTestModel({
        id: `gap-${count}`, family: "gap", name: `gap-${count}`, stands: false,
        dimensions: {}, provenance: { models: {}, bands: {}, figures: {}, units: {} },
        parts, connections, joints, sites: [], materials: [], images: [], fragments: [], lines: [],
        physics: { mass: count, material: "wood" },
      });
      const posedIds: Set<string> = new Set();
      const tracked: IModelRecord = {
        ...base,
        links: new Proxy(base.links, {
          get(target, prop, receiver) {
            if (typeof prop === "string") posedIds.add(prop);
            return Reflect.get(target, prop, receiver);
          },
        }),
      };
      const expectedReader = modelReader(base, { tables: ["gap"], sites: [] });
      const trackedReader = modelReader(tracked, { tables: ["gap"], sites: [] });
      const state = { j_0: [0.1] };
      const expected = expectedReader.read({ type: "gap", state, from: ["p_0"], to: ["p_1"] });
      const actual = trackedReader.read({ type: "gap", state, from: ["p_0"], to: ["p_1"] });
      assert.ok(expected.success && actual.success);
      assert.ok(Math.abs(actual.value.metres - 0.5) < 1e-9, `expected 0.5 m gap, got ${actual.value.metres}`);
      assert.deepEqual(actual.value, expected.value);
      assert.deepEqual([...posedIds].sort(compareCodeUnits), ["p_0", "p_1"]);

      // Positive control: querying p_2 adds only p_2, leaving p_3..p_{count-1} untouched.
      const movedTwo = trackedReader.read({ type: "gap", state, from: ["p_0"], to: ["p_2"] });
      assert.ok(movedTwo.success);
      assert.ok(Math.abs(movedTwo.value.metres - 1.5) < 1e-9, `expected 1.5 m gap, got ${movedTwo.value.metres}`);
      assert.deepEqual([...posedIds].sort(compareCodeUnits), ["p_0", "p_1", "p_2"]);
    }
  });
});
