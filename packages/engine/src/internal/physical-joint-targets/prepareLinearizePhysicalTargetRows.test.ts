import type { IAutoMovieLinearizePhysicalTargetRows, IAutoMoviePoses } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLinearizePhysicalTargetRows } from "./prepareLinearizePhysicalTargetRows";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareLinearizePhysicalTargetRows", () => {
  it("reuses the frozen baseline for rows the probe leaves or moves rigidly", () => {
    // Each row's model reads the probed x of its first bone plus a row offset,
    // so a re-evaluated row shows the probe and a baseline row the accepted x.
    const rows = [row(["a"], 0), row(["b"], 10), row(["a", "b"], 100, true), row(["a", "b"], 1000)];
    const accepted = poses(1, 2);
    const probe = poses(5, 7);
    const linearize = prepareLinearizePhysicalTargetRows(rows)(accepted);
    // Every row re-evaluated without a moved set.
    assert.deepEqual(linearize(probe), [5, 17, 105, 1005]);
    // Moving "a": row b keeps its baseline; the rigid pair row re-evaluates as
    // only part of it moved.
    assert.deepEqual(linearize(probe, ["a"]), [5, 12, 105, 1005]);
    // Moving both: the rigid-invariant pair keeps its baseline.
    assert.deepEqual(linearize(probe, ["a", "b"]), [5, 17, 101, 1005]);
    // Moving neither: all baselines.
    assert.deepEqual(linearize(probe, []), [1, 12, 101, 1001]);
  });
});

function row(bones: string[], offset: number, rigidInvariant?: boolean): IAutoMovieLinearizePhysicalTargetRows.IRows {
  const read = (p: IAutoMoviePoses): number[] => [p[bones[0]!]!.position.x + offset];
  return { bones, ...(rigidInvariant ? { rigidInvariant } : {}), measure: read, linearize: () => read };
}

function poses(a: number, b: number): IAutoMoviePoses {
  return {
    a: { position: { x: a, y: 0, z: 0 }, rotation: IDENTITY },
    b: { position: { x: b, y: 0, z: 0 }, rotation: IDENTITY },
  };
}
