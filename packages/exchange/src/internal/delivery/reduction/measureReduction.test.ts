import type { IAutoMovieFilmDeliveryCapture } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createTake } from "../../test/export/createTake";
import type { IReductionStudy } from "./IReductionStudy";
import { measureReduction } from "./measureReduction";
import { measureReductions } from "./measureReductions";

const IDENTITY: readonly number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const largest: number = 8.98846567431158e307;

/** Vertices of a skin of two joints, whose changes move weight from the first joint to the second. */
function study(positions: Float32Array, changed: readonly (readonly [vertex: number, weight: number])[], radius: number): IReductionStudy {
  return {
    node: 0, joints: [0, 1], inverse: Float32Array.from([...IDENTITY, ...IDENTITY]), positions, radius,
    changes: {
      vertices: Int32Array.from(changed, ([vertex]) => vertex),
      offsets: Int32Array.from([0, ...changed.map((_, i) => 2 * i + 2)]),
      joints: Uint16Array.from(changed.flatMap(() => [0, 1])),
      deltas: Float64Array.from(changed.flatMap(([, weight]) => [-weight, weight])),
      totals: Float64Array.from(changed, ([, weight]) => 2 * weight),
    },
    palette: new Float64Array(24), worst: null,
  };
}

describe("the way of a vertex whose weights were reduced", (): void => {
  test("keeps the earliest witness across zero, tied, subnormal and large displacements", (): void => {
    // The last two vertices transfer half their weight to the translated joint. The first is unchanged.
    const skin: IReductionStudy = study(Float32Array.of(0, 0, 0, 0, 1, 0, 0, 0, 1), [[1, 0.5], [2, 0.5]], 1);
    function sample(label: string, translation: number): [number, readonly string[]] {
      const moving: number[] = [...IDENTITY.slice(0, 12), translation, 0, 0, 1];
      measureReduction(skin, [IDENTITY, moving], undefined, [label], new Float64Array(0));
      return [skin.worst!.maximum, skin.worst!.witness];
    }
    sample("bind", -0);
    assert.deepEqual(sample("hold", 0), [0, ["bind", "vertex", "0"]]);
    assert.deepEqual(sample("small", 2 * Number.MIN_VALUE), [Number.MIN_VALUE, ["small", "vertex", "1"]]);
    sample("large", largest);
    assert.deepEqual(sample("reverse", -largest), [largest / 2, ["large", "vertex", "1"]]);
    assert.deepEqual(sample("overflow", Infinity), [Infinity, ["overflow", "vertex", "1"]]);
  });

  test("reads no place of a vertex whose changed weights cannot move it as far as another", (): void => {
    // Joint 1 stands 2 m from its bind. The first vertex loses a quarter to it and moves half a
    // metre. The second loses a thousandth, less than 5 mm at a radius of 0.1 m.
    let reads: number = 0;
    const positions: Float32Array = new Proxy(Float32Array.of(0, 0.1, 0, 0, 0, 0.1), {
      get(target: Float32Array, key: string | symbol): unknown {
        if (key === "3") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const skin: IReductionStudy = study(positions, [[0, 0.25], [1, 0.001]], 0.1);
    measureReduction(skin, [IDENTITY, [...IDENTITY.slice(0, 12), 2, 0, 0, 1]], undefined, ["still"], new Float64Array(0));
    assert.equal(skin.worst!.maximum, 0.5);
    assert.deepEqual(skin.worst!.witness, ["still", "vertex", "0"]);
    assert.equal(reads, 0);
  });

  test("starts every take from the file at rest and finds the worst of all", (): void => {
    const influence = {
      // A quarter of the vertex belongs to the moving node 0, and packing takes it away.
      node: 2, joints: [1, 0], positions: Float32Array.of(0, 0, 0),
      inverse: Float32Array.from([...IDENTITY, ...IDENTITY]),
      source: { joints: ["hips", "spine"], weights: [0.75, 0.25, 0, 0], boneIndices: [0, 1, 0, 0] },
      indices: [Uint8Array.of(0, 0, 0, 0)], weights: [Float32Array.of(1, 0, 0, 0)],
    };
    const nodes = [{ translation: [0, 0, 0] }, {}, {}];
    const takes: IAutoMovieFilmDeliveryCapture.ITake[] = ([["move", 1], ["return", 2]] as const).map(([name, speed]) => ({
      ...createTake({ path: "translation", times: [0, 1], interpolation: "LINEAR" }, [0, 1], (time): number[] => [time * speed, 0, 0]).take,
      prefix: ["clip", name],
    }));
    assert.deepEqual(measureReductions([influence], nodes, takes), [{ type: "measured", metric: "position-m", maximum: 0.5, bound: null,
      witness: ["clip", "return", "second", "1", "at", "vertex", "0"] }]);
    // At rest both joints stand together, and without a take nothing was observed.
    assert.equal(measureReductions([influence], nodes, [{ ...takes[0]!, rows: [], tracks: [] }])[0]!.maximum, 0);
    assert.deepEqual(measureReductions([influence], nodes, []), [null]);
  });
});
