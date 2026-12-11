import assert from "node:assert/strict";
import { test } from "vitest";
import { readMissingGeometryRefusal } from "../../test/engine/geometry/readMissingGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { IAutoMovieLoftChain, IAutoMovieLoftSurfaceJet, IAutoMovieSolidSurface } from "@automovie/interface";


import { at } from "./at";

const J: IAutoMovieSolidSurface.IJet = { p: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], uu: [2, 0, 0], uv: [0, 2, 0], vv: [0, 0, 2] };
function solid(jet: IAutoMovieSolidSurface["jet"]): IAutoMovieLoftChain {
  return {
    name: "solid",
    order: 1,
    rule: "polar",
    samples: 4,
    layers: [
      { y: 0, coefficients: [1, 1], slopes: [0, 0] },
      { y: 1, coefficients: [1, 1], slopes: [0, 0] },
    ],
    solid: { stations: [0, 1], surface: { name: "solid", orientation: 1, jet } },
  };
}

void test("renames a solid surface's u, v jet to the chart's s, t jet", (): void => {
  const seen: number[][] = [];
  const jet: IAutoMovieLoftSurfaceJet = requireGeometryValue(at(
    solid((s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
      seen.push([s, t]);
      return { success: true, value: J };
    }),
    0.5,
    0.25,
  ));
  assert.deepEqual(seen, [[0.5, 0.25]]);
  assert.deepEqual(jet, { p: J.p, s: J.u, t: J.v, ss: J.uu, st: J.uv, tt: J.vv });
});

void test("refuses a station outside a solid chain's layers", (): void => {
  const result: ReturnType<typeof at> = at(solid(() => ({ success: true, value: J })), 2, 0);
  assert.equal(readMissingGeometryRefusal(result), "The requested jet is outside the loft's owned original domain.");
  assert.ok(!result.success);
  assert.equal(result.errors[0]?.path, "$input.s");
  assert.equal(result.errors[0]?.value, 2);
});

void test("preserves the source refusal at an admitted loft station", (): void => {
  const failure: ReturnType<IAutoMovieSolidSurface["jet"]> = refuseGeometry(
    "surface",
    "The admitted station reaches a contracted section.",
    { path: "$input.section", value: 0.5 },
  );
  const source: IAutoMovieLoftChain = solid(() => failure);
  assert.strictEqual(at(source, 0.5, 0.25), failure);
});
