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
});
