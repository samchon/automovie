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

  test("refuses a chart whose distance from its chord leaves binary64", (): void => {
    // The middle lies twice the largest number away from both ends.
    const patch: Patch = {
      ...quarter({ deviationMm: 1 }, 1),
      evaluate: (u) => ({
        point: [u === 0.5 ? Number.MAX_VALUE : -Number.MAX_VALUE, 0, 0],
        du: [1, 0, 0],
        dv: [0, 1, 0],
      }),
    };
    assert.throws(() => settleAtlasSteps64(patch, 100), /finite/);
  });

  test("divides an S-shaped line that crosses its chord in the middle", (): void => {
    const height: number = 100;
    const deviationMm: number = 1;
    // The line leaves its chord by up to height / (6 sqrt(3)), but not at the middle.
    const rise = (u: number): number => height * u * (1 - u) * (1 - 2 * u);
    const { u, kept } = settleAtlasSteps64({
      ...quarter({ deviationMm }, 1),
      evaluate: (s, v) => ({ point: [1000 * s, rise(s), 500 * v], du: [1000, 0, 0], dv: [0, 0, 500] }),
    }, 100_000);
    assert.equal(kept, true);
    let farthest: number = 0;
    for (let k: number = 0; k < u; ++k)
      for (let i: number = 1; i < 32; ++i) {
        const share: number = i / 32;
        const chord: number = (1 - share) * rise(k / u) + share * rise((k + 1) / u);
        farthest = Math.max(farthest, Math.abs(rise((k + share) / u) - chord));
      }
    assert.ok(farthest <= deviationMm, `${u} intervals leave ${farthest}`);
  });

  test("divides a saddle whose lattice lines are straight", (): void => {
    const height: number = 100;
    const deviationMm: number = 1.1;
    const saddle = (stepsU: Patch["stepsU"], stepsV: Patch["stepsV"], maxVertices: number = 100_000) => {
      const { u, v, kept } = settleAtlasSteps64({
        ...quarter(stepsU, stepsV),
        evaluate: (s, t) => ({ point: [1000 * s, height * s * t, 500 * t], du: [1000, 0, 0], dv: [0, 0, 500] }),
      }, maxVertices);
      return [u, v, kept];
    };
    // The diagonal of one cell lies height / (4 u v) away from the surface at its middle.
    const cells: number = height / 4 / deviationMm;
    assert.deepEqual(saddle({ deviationMm }, 1), [Math.ceil(cells), 1, true]);
    assert.deepEqual(saddle({ deviationMm }, { deviationMm }), [Math.ceil(Math.sqrt(cells)), Math.ceil(Math.sqrt(cells)), true]);
    assert.deepEqual(saddle({ deviationMm }, 1, 10), [1, 1, false]);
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
