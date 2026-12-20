import { AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type { IAutoMovieHumanLoftMesh, IAutoMovieLoftChain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyRootsArea } from "./humanBodyRootsArea";
import { humanBodyRootsJoin } from "./humanBodyRootsJoin";

test("a narrow port retains signed area across reflection and knot refinement", (): void => {
  // The entire excursion fits between two legacy 1/64 samples. Outside
  // those spans the curve stays at the origin, so every old sample is zero.
  const n: number = 512;
  const s: number[] = new Array(n).fill(0);
  const t: number[] = new Array(n).fill(0);
  s.splice(2, 4, 0, 2, 3, 1);
  t.splice(2, 4, 1, 2, 0, -1);
  // Independent three-node Gauss integration of phase times station
  // derivative, exact on each span for degree at most five.
  const root: number[] = [...s, ...t];
  let expected: number = 0;
  for (let i: number = 0; i < n; ++i)
    for (const j of [-1, 0, 1]) {
      const u: number = Math.PI * (2 * i + 1 + j * Math.sqrt(3 / 5)) / n;
      const [, phase, ds] = AutoMovieGeometrySplineCurve.evaluate(root, n, u);
      expected += (j === 0 ? 8 : 5) * phase * ds * Math.PI / (9 * n);
    }
  assert.ok(expected > 0);
  assert.ok(nclose(humanBodyRootsArea(root), expected, 1e-12));
  function refine(values: number[]): number[] {
    return values.flatMap((v: number, i: number): number[] => {
      const next: number = values[(i + 1) % n]!;
      return [(values[(i + n - 1) % n]! + 6 * v + next) / 8, (v + next) / 2];
    });
  }
  const twin: number[] = [
    ...refine(s).map((v: number): number => v + 700),
    ...refine(t).map((v: number): number => 2 * Math.PI - v),
  ];
  assert.ok(nclose(humanBodyRootsArea(twin), -expected, 1e-12));
});

test("a collapsed non-winding port refuses before changing a retained mesh", (): void => {
  const host: IAutoMovieLoftChain = {
    name: "host", rule: "polar", order: 1, samples: 4,
    layers: [
      { y: 0, coefficients: [1, 1], slopes: [0, 0] },
      { y: 10, coefficients: [1, 1], slopes: [0, 0] },
    ],
  };
  const mesh: IAutoMovieHumanLoftMesh.IContext = {
    positions: [0, 0, 0, 0, 1, 0, 0, 0, 1], indices: [0, 1, 2],
    groups: [{ name: "accepted", start: 0 }],
  };
  const coordinates: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 1];
  const prior: { mesh: IAutoMovieHumanLoftMesh.IContext; coordinates: number[] } =
    structuredClone({ mesh, coordinates });
  const result: ReturnType<typeof humanBodyRootsJoin> = humanBodyRootsJoin(
    mesh, coordinates, host, 0, { ...host, name: "arm" },
    { chain: "arm", base: "host", end: "bottom", reach: 1, root: [1, 2, 3, 4, 0, 0, 0, 0] },
    [0, 1, 2], [0, 2, 4], [0, 1, 2], [[0, 0], [1, 0], [0, 1]], "port",
  );
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.path, "$input.root.root");
  assert.match(result.errors[0]!.reason, /arm.*host/);
  assert.deepEqual({ mesh, coordinates }, prior);
});
