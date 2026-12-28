import assert from "node:assert/strict";
import type { IAutoMovieTessellateParametricAtlas64 } from "@automovie/interface";
import { describe, test } from "vitest";

import { settleAtlasSteps64 } from "./settleAtlasSteps64";

describe("settleAtlasSteps64", (): void => {
  type Patch = IAutoMovieTessellateParametricAtlas64.IPatch;
  const radius: number = 1000;

  /** A quarter of a cylinder, curved along u and straight along v. */
  function quarter(stepsU: Patch["stepsU"], stepsV: Patch["stepsV"]): Patch {
    return {
      id: "quarter",
      stepsU,
      stepsV,
      evaluate: (u, v) => {
        const angle: number = (Math.PI / 2) * u;
        return {
          point: [radius * Math.cos(angle), radius * Math.sin(angle), 500 * v],
          du: [-Math.sin(angle), Math.cos(angle), 0],
          dv: [0, 0, 500],
        };
      },
      edges: [],
    };
  }

  test("takes the fewest intervals whose sagitta keeps half of the deviation", (): void => {
    for (const deviationMm of [0.1, 2, 40]) {
      const { u, v, kept } = settleAtlasSteps64(
        quarter({ deviationMm }, { deviationMm }),
        100_000,
      );
      const fewest: number = Math.ceil(
        Math.PI / 4 / Math.acos(1 - deviationMm / 2 / radius),
      );
      assert.deepEqual([u, v, kept], [fewest, 1, true]);
    }
  });

  test("reads each point of the chart once over all rounds and both ways", (): void => {
    const read: string[] = [];
    const chart: Patch = quarter({ deviationMm: 0.5 }, { deviationMm: 0.5 });
    const { u, v } = settleAtlasSteps64({
      ...chart,
      evaluate: (...at) => {
        read.push(at.join());
        return chart.evaluate(...at);
      },
    }, 100_000);
    assert.equal(new Set(read).size, read.length);
    // Every corner of the lattice at the end is among them, so it is not read for the mesh again.
    for (let x: number = 0; x <= u; ++x)
      for (let y: number = 0; y <= v; ++y) assert.ok(read.includes(`${x / u},${y / v}`));
  });

  test("keeps stated counts without reading the chart", (): void => {
    const patch: Patch = {
      ...quarter(3, 4),
      evaluate: () => {
        throw new Error("read");
      },
    };
    assert.deepEqual(settleAtlasSteps64(patch, 1), {
      u: 3,
      v: 4,
      deviationMm: null,
      kept: true,
    });
  });

  test("ends at the vertex budget and tells the deviation that is left", (): void => {
    const lattice = settleAtlasSteps64(quarter({ deviationMm: 2 }, 1), 20);
    assert.deepEqual([lattice.u, lattice.v, lattice.kept], [1, 1, false]);
    const sagitta: number = radius * (1 - Math.cos(Math.PI / 4));
    assert.ok(
      Math.abs(lattice.deviationMm! - sagitta) <= 16 * Number.EPSILON * radius,
    );
  });

  test("refuses a chart that leaves the numbers", (): void => {
    const patch: Patch = {
      ...quarter({ deviationMm: 1 }, 1),
      evaluate: () => ({ point: [NaN, 0, 0], du: [1, 0, 0], dv: [0, 1, 0] }),
    };
    assert.throws(() => settleAtlasSteps64(patch, 100), /finite/);
  });

  test("reads each chord endpoint coordinate once without per-point map(Math.abs) (NM69)", (): void => {
    let pointElementReads: number = 0;
    let pointCount: number = 0;
    const base: Patch = quarter({ deviationMm: 2 }, 1);
    const tracked: Patch = {
      ...base,
      evaluate: (u, v) => {
        const jet = base.evaluate(u, v);
        pointCount += 1;
        const point = new Proxy(jet.point, {
          get(target, prop, receiver) {
            if (prop === "0" || prop === "1" || prop === "2") pointElementReads += 1;
            return Reflect.get(target, prop, receiver);
          },
        });
        return { ...jet, point };
      },
    };
    const lattice = settleAtlasSteps64(tracked, 100_000);
    assert.equal(lattice.kept, true);
    // Each interior chord endpoint is read once for `off` + `largest` and once as `previous`: <= 6 reads/point (vs 9+ with .map(Math.abs)).
    assert.ok(
      pointElementReads <= 6 * pointCount,
      `expected <= ${6 * pointCount} coordinate reads for ${pointCount} evaluated points, got ${pointElementReads}`,
    );
  });
});
