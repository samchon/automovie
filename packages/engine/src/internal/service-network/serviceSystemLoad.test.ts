import type { IAutoMovieServiceSystemLoad } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceSystemLoad } from "./serviceSystemLoad";

const NETWORK = {
  nodes: [
    {
      ports: [
        { system: "water", direction: "out", demand: 2 },
        { system: "water", direction: "in", demand: 5 },
        { system: "gas", direction: "out", demand: 7 },
      ],
    },
    { ports: [{ system: "water", direction: "out", demand: 3 }] },
  ],
};
const load = (flow: string): number =>
  serviceSystemLoad({
    network: NETWORK,
    system: { id: "water", flow },
  } as unknown as IAutoMovieServiceSystemLoad.IProps);

void test("sums the outlet demand of a system flowing to its root", (): void => {
  assert.equal(load("to-root"), 5);
});

void test("sums the inlet demand of any other flow", (): void => {
  assert.equal(load("from-root"), 5);
  assert.equal(load("undirected"), 5);
});
