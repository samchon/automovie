import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { leastRows } from "../unknown-measures/leastRows";
import { holdPatchLengths } from "./holdPatchLengths";

/** Measure a polyline path length in metres. */
function pathLength(points: readonly number[][], path: readonly number[]): number {
  let total: number = 0;
  for (let i: number = 1; i < path.length; ++i) {
    const a: number[] = points[path[i - 1]!]!;
    const b: number[] = points[path[i]!]!;
    total += hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  }
  return total;
}

describe("holdPatchLengths", () => {
  test("stops at derived 1e-5 m visual tolerance in fewer solver evaluations than 1e-10 m", () => {
    // Two intersecting bent paths sharing vertex 1 so the two dilation modes couple nonlinearly.
    const makePoints = (): number[][] => [
      [0, 0, 0],
      [0.4, 0.3, 0.1],
      [1.0, 0.1, 0],
      [0.2, -0.5, 0.2],
      [0.8, 0.7, -0.1],
    ];
    const paths: number[][] = [
      [0, 1, 2],
      [3, 1, 4],
    ];
    const metres: number[] = [1.4, 1.6];

    const ptsNow: number[][] = makePoints();
    let evalsNow: number = 0;
    const missed: number = holdPatchLengths(ptsNow, paths, metres, () => ++evalsNow);
    assert.equal(missed, -1);
    assert.ok(Math.abs(pathLength(ptsNow, paths[0]!) - metres[0]!) <= 1e-5);
    assert.ok(Math.abs(pathLength(ptsNow, paths[1]!) - metres[1]!) <= 1e-5);

    // Positive control: solving the identical coupled system to 1e-10 m takes strictly more LM iterations.
    const ptsOld: number[][] = makePoints();
    const orig: number[][] = ptsOld.map((p) => [...p]);
    const modes = paths.map((path, i) => {
      const ids: number[] = [...new Set(path)];
      const centre: number[] = [0, 0, 0];
      for (const id of ids) for (let k: number = 0; k < 3; ++k) centre[k]! += orig[id]![k]! / ids.length;
      const span: number = pathLength(orig, path);
      return { ids, centre, scale: 2 * (1 + metres[i]! / span) };
    });
    let evalsOld: number = 0;
    const oldResidual = (at: readonly number[]): number[] => {
      ++evalsOld;
      for (let i: number = 0; i < ptsOld.length; ++i)
        for (let k: number = 0; k < 3; ++k) ptsOld[i]![k] = orig[i]![k]!;
      modes.forEach(({ ids, centre, scale }, i) => {
        const shift: number = scale * (at[i]! - 0.5);
        for (const id of ids)
          for (let k: number = 0; k < 3; ++k)
            ptsOld[id]![k]! += shift * (orig[id]![k]! - centre[k]!);
      });
      return paths.map((path, i) => pathLength(ptsOld, path) - metres[i]!);
    };
    const atOld = leastRows(oldResidual, [0.5, 0.5], 1e-10);
    oldResidual(atOld);
    assert.ok(
      evalsNow < evalsOld,
      `expected fewer residual evaluations at 1e-6/1e-5 m (${evalsNow}) than at 1e-10 m (${evalsOld})`,
    );
  });
});
