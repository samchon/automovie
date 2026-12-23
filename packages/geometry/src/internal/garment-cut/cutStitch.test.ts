import type { IAutoMovieGarmentEdge } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICutRun } from "./ICutRun";
import { cutNear } from "./cutNear";
import { cutRun } from "./cutRun";
import { cutStitch } from "./cutStitch";

test("space stitches between mandatory corners without overlaying another grid", (): void => {
  const a: ICutRun = side("a", 0.0605, 0.03);
  const b: ICutRun = side("b", 0.05, 0.03);
  const seam = cutStitch({
    id: "join",
    a: [{ panel: "a", edge: "side", from: 0, to: 1 }],
    b: [{ panel: "b", edge: "side", from: 1, to: 0 }],
  }, new Map([["a", new Map([["side", a]])], ["b", new Map([["side", b]])]]));
  // The reverse corner lies at 40 mm. Only the first span needs a subdivision.
  const expected = [0, 0.02, 0.04, 0.0605, 0.09];
  assert.equal(seam.a.length, expected.length);
  assert.equal(seam.b.length, expected.length);
  for (const [side, vertices] of [[a, seam.a], [b, seam.b]] as const) {
    assert.equal(side.stations.size, expected.length);
    const stations = [...side.stations].sort(([x], [y]) => side === a ? x - y : y - x);
    for (const [i, [t, vertex]] of stations.entries()) {
      assert.equal(vertices[i], vertex);
      assert.ok(Math.abs((side === a ? t : 1 - t) * side.length - expected[i]!) < 1e-12);
    }
  }
});

test("corners of the two sides a hundredth of the seam apart are one stitch, each at its own place", (): void => {
  const stitch = (corner: number): [number, number][] => {
    const a: ICutRun = side("a", 0.0605);
    const b: ICutRun = side("b", corner);
    const seam = cutStitch({
      id: "join",
      a: [{ panel: "a", edge: "side", from: 0, to: 1 }],
      b: [{ panel: "b", edge: "side", from: 1, to: 0 }],
    }, new Map([["a", new Map([["side", a]])], ["b", new Map([["side", b]])]]));
    const places = (run: ICutRun): Map<{ index: number }, number> => new Map([...run.stations].map(([t, vertex]) => [vertex, t]));
    const [own, other] = [places(a), places(b)];
    return seam.a.map((vertex, i) => [own.get(vertex)! * 0.09, (1 - other.get(seam.b[i]!)!) * 0.09]);
  };
  const near = (found: [number, number][], expected: [number, number][]): void => {
    assert.equal(found.length, expected.length, JSON.stringify(found));
    for (const [i, pair] of found.entries())
      for (const [k, value] of pair.entries()) assert.ok(Math.abs(value - expected[i]![k]!) < 1e-12, JSON.stringify(found));
  };
  // The corner of the reversed side lies 0.4 mm, then 1.5 mm before the other.
  near(stitch(0.0299), [[0, 0], [0.0605, 0.0601], [0.09, 0.09]]);
  near(stitch(0.031), [[0, 0], [0.059, 0.059], [0.0605, 0.0605], [0.09, 0.09]]);
});

function side(id: string, corner: number, spacing?: number): ICutRun {
  const edge: IAutoMovieGarmentEdge = {
    id: "side", allowance: 0,
    points: [{ x: 0, y: 0 }, { x: corner, y: 0 }, { x: 0.09, y: 0 }],
  };
  return cutRun({ id, grain: { x: 1, y: 0 }, edges: [edge] }, edge, cutNear([{ edges: [edge] }]), spacing);
}
