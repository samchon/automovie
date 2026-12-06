import type { IAutoMovieServiceNode, IAutoMovieServiceSystem } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { wastePortsOf } from "./wastePortsOf";

const SYSTEMS: ReadonlyMap<string, IAutoMovieServiceSystem> = new Map([
  ["waste", { id: "waste", discipline: "drainage", medium: "waste-water" }],
  ["storm", { id: "storm", discipline: "drainage", medium: "storm-water" }],
  ["cold", { id: "cold", discipline: "supply", medium: "waste-water" }],
] as [string, IAutoMovieServiceSystem][]);

void test("keeps only outlet ports of a waste-water drainage system", (): void => {
  const node = {
    ports: [
      { id: "a", system: "waste", direction: "out" },
      { id: "b", system: "waste", direction: "in" },
      { id: "c", system: "storm", direction: "out" },
      { id: "d", system: "cold", direction: "out" },
      { id: "e", system: "missing", direction: "out" },
    ],
  } as unknown as IAutoMovieServiceNode;
  assert.deepEqual(wastePortsOf(node, SYSTEMS), [node.ports[0]]);
});
