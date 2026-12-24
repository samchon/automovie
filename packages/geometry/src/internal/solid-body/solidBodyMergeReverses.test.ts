import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISolidGridReadings } from "../solid-chart-mesh/ISolidGridReadings";
import { gridSolidMesh } from "../solid-chart-mesh/gridSolidMesh";
import { solidMeshCreate } from "../solid-mesh/solidMeshCreate";
import { solidBodyMergeReverses } from "./solidBodyMergeReverses";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

// A tube of radius r(u) about the station axis y; v is the phase.
function tube(radius: (u: number) => number, slope: (u: number) => number): IAutoMovieSolidSurface {
  return {
    name: "tube",
    orientation: 1,
    period: 2 * Math.PI,
    jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({ success: true, value: {
      p: [radius(u) * Math.cos(v), u, radius(u) * Math.sin(v)],
      u: [slope(u) * Math.cos(v), 1, slope(u) * Math.sin(v)],
      v: [-radius(u) * Math.sin(v), 0, radius(u) * Math.cos(v)],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    } }),
  };
}

describe("solidBodyMergeReverses", (): void => {
  test("draws checked grid nodes once and resamples only changed coordinates", (): void => {
    const source: IAutoMovieSolidSurface = tube((): number => 2, (): number => 0);
    let calls: number = 0;
    const surface: IAutoMovieSolidSurface = {
      ...source,
      jet(u: number, v: number) {
        ++calls;
        return source.jet(u, v);
      },
    };
    const checkedGrid = solidBodyMergeReverses(surface, 3, 3, 8).value;
    assert.ok(checkedGrid !== null && checkedGrid.readings !== null);
    assert.equal(checkedGrid.reversed, false);
    const readings: ISolidGridReadings = checkedGrid.readings;
    assert.equal(calls, 7 * 16);
    const phases: number[] = Array.from(
      { length: 8 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 8,
    );
    const face: IAutoMovieSolidMesh.IFace = {
      surface, stations: [0, 1, 2, 3], phases, loops: [],
    };
    for (const [stations, expected] of [
      [[0, 1, 2, 3], 0],
      [[0, 1 + Number.EPSILON, 2, 3], 8],
    ] satisfies [number[], number][]) {
      const baseline = gridSolidMesh(solidMeshCreate(), { ...face, stations });
      assert.ok(baseline.success && baseline.value !== null);
      calls = 0;
      const checked = gridSolidMesh(solidMeshCreate(), { ...face, stations }, readings);
      assert.equal(calls, expected);
      assert.ok(checked.success && checked.value !== null);
      const { source, residual, local, ...data } = checked.value;
      const {
        source: originalSource, residual: originalResidual, local: originalLocal, ...originalData
      } = baseline.value;
      assert.deepEqual(data, originalData);
      for (const [u, v] of data.chart.values()) {
        assert.equal(source(u, v), originalSource(u, v));
        assert.equal(residual(u, v), originalResidual(u, v));
      }
      const ids: number[] = Array.from(data.chart.keys());
      const charts = Array.from(data.chart.values());
      assert.deepEqual(local(ids, charts), originalLocal(ids, charts));
    }
    calls = 0;
    const changed = gridSolidMesh(
      solidMeshCreate(), { ...face, phases: phases.slice(1) }, readings,
    );
    assert.ok(changed.success && changed.value !== null);
    assert.equal(calls, 7 * 4);
  });

  test("a smooth tube keeps its normals coherent", (): void => {
    assert.equal(solidBodyMergeReverses(tube((): number => 1, (): number => 0), 2, 3, 8).value?.reversed, false);
    assert.equal(solidBodyMergeReverses(tube((u: number): number => 1 + 0.25 * u, (): number => 0.25), 2, 3, 8).value?.reversed, false);
  });

  test("a vanishing tangent is a reversal", (): void => {
    // The radius reaches zero at the end station, so the phase tangent vanishes.
    assert.deepEqual(solidBodyMergeReverses(tube((u: number): number => 2 - u, (): number => -1), 2, 3, 8).value, { reversed: true, readings: null });
  });

  test("a radius crossing zero flips the normal between rows", (): void => {
    assert.equal(solidBodyMergeReverses(tube((u: number): number => 0.9 - u, (): number => -1), 2, 4, 8).value?.reversed, true);
  });

  test("too few phase columns to separate opposite normals reads as reversed", (): void => {
    // Two phase samples per column pair: 0 and pi face opposite directions.
    assert.equal(solidBodyMergeReverses(tube((): number => 1, (): number => 0), 2, 3, 1).value?.reversed, true);
  });
});
