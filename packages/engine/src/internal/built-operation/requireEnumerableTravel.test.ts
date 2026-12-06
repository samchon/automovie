import type { IAutoMovieBuiltEnvironment, IAutoMovieMovablePanel } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { requireEnumerableTravel } from "./requireEnumerableTravel";

const ENVIRONMENT = { id: "house" } as IAutoMovieBuiltEnvironment;
const panel = (kind: "prismatic" | "revolute", min: number, max: number): IAutoMovieMovablePanel =>
  ({ id: "leaf", element: "leaf", motion: { kind, axis: { x: 0, y: 1, z: 0 }, pivot: { x: 0, y: 0, z: 0 }, min, max } }) as IAutoMovieMovablePanel;

void test("admits a travel through its rest with at most one full turn", (): void => {
  requireEnumerableTravel(ENVIRONMENT, panel("prismatic", 0, 1));
  requireEnumerableTravel(ENVIRONMENT, panel("prismatic", -1, 0));
  requireEnumerableTravel(ENVIRONMENT, panel("revolute", -Math.PI, Math.PI));
  requireEnumerableTravel(ENVIRONMENT, panel("prismatic", -4, 4));
});

void test("refuses a travel that misses its rest, is empty or turns past a full turn", (): void => {
  for (const [kind, min, max] of [
    ["prismatic", 0.5, 1],
    ["prismatic", -1, -0.5],
    ["prismatic", 0, 0],
    ["revolute", -4, 4],
  ] as const)
    assert.throws(
      () => requireEnumerableTravel(ENVIRONMENT, panel(kind, min, max)),
      new RegExp(`panel "leaf" of built environment "house" travels \\[${min}, ${max}\\], which no swept envelope can enumerate`),
    );
});
