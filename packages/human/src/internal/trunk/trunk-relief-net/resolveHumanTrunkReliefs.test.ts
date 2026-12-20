import { AutoMovieGeometryLoftRelief } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type { IAutoMovieLoftRelief } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildHumanWallScaleProfile } from "../../native-body/native-scaling/buildHumanWallScaleProfile";
import { resolveHumanTrunkReliefs } from "./resolveHumanTrunkReliefs";

function patch(name: string): IAutoMovieLoftRelief {
  const rows: number = 19;
  const columns: number = 11;
  const heights: number[] = new Array(rows * columns).fill(0);
  for (let row: number = 3; row < rows - 3; ++row)
    heights.fill(1, row * columns + 3, (row + 1) * columns - 3);
  return {
    name,
    axis: [1, 0, 0],
    stations: { start: 0, end: 160 },
    phases: { start: -1, end: 1 },
    rows,
    columns,
    heights,
  };
}

test("a caliper edit inside a long patch has compact support and a smooth return", (): void => {
  const source: IAutoMovieLoftRelief = patch("wide");
  const placed: IAutoMovieLoftRelief = { ...source, axis: [0, 0, -1] };
  const [net]: IAutoMovieLoftRelief[] = resolveHumanTrunkReliefs(
    [source],
    [placed],
    buildHumanWallScaleProfile(
      [[60, [1, 1]], [80, [2, 2]], [100, [1, 1]]],
      140,
      1,
    ),
  );
  assert.equal(net!.axis[2], -1);
  assert.notEqual(net!.heights, source.heights);
  // A 10 mm cubic lattice has three changed rows, with increments
  // 1/2, 1, 1/2. Cardinal cubic weights at a knot are (1,4,1)/6.
  const jet: number[] = AutoMovieGeometryLoftRelief.jet(net!, 80, 0);
  assert.ok(nclose(jet[0]!, 11 / 6, 1e-13));
  assert.ok(nclose(jet[1]!, 0, 1e-13));
  assert.ok(nclose(jet[3]!, -0.01, 1e-13));
  assert.ok(nclose(AutoMovieGeometryLoftRelief.jet(source, 80, 0)[0]!, 1, 1e-13));
  // The outer two changed basis functions stop 20 mm from their peaks.
  for (const station of [40, 50, 110, 120]) {
    const neutral: number[] = AutoMovieGeometryLoftRelief.jet(source, station, 0);
    const edited: number[] = AutoMovieGeometryLoftRelief.jet(net!, station, 0);
    for (const [i, value] of neutral.entries())
      assert.ok(nclose(edited[i]!, value, 1e-13));
  }
});

test("the same area scale follows opposite placed directions without a naming rule", (): void => {
  const a: IAutoMovieLoftRelief = patch("a");
  const b: IAutoMovieLoftRelief = patch("b");
  const nets: IAutoMovieLoftRelief[] = resolveHumanTrunkReliefs(
    [a, b],
    [{ ...b, axis: [0, 0, -1] }, { ...a, axis: [0, 0, 1] }],
    buildHumanWallScaleProfile([[20, [2, 1.125]]], 120, 1.125),
  );
  for (const [index, net] of nets.entries()) {
    const [height]: number[] = AutoMovieGeometryLoftRelief.jet(net, 80, 0);
    assert.ok(nclose(net.axis[2] * height!, index === 0 ? 1.5 : -1.5, 1e-13));
  }
  assert.throws((): void => {
    resolveHumanTrunkReliefs(
      [a, b],
      [a],
      buildHumanWallScaleProfile([[20, [1, 1]]], 120, 1),
    );
  }, /absent: b/);
  assert.ok(nclose(AutoMovieGeometryLoftRelief.jet(a, 80, 0)[0]!, 1, 1e-13));
});
