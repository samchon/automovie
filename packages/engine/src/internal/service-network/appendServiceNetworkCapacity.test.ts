import type { IAutoMovieServiceNetwork } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceNetworkCapacity } from "./appendServiceNetworkCapacity";

const network = (demand: number, root: string = "A"): IAutoMovieServiceNetwork =>
  ({
    systems: [{ id: "w", flow: "from-root", root, capacity: 1 }],
    nodes: [
      { id: "A", state: null, ports: [{ id: "a-out", system: "w", direction: "out", demand: 0 }] },
      { id: "B", state: null, ports: [{ id: "b-in", system: "w", direction: "in", demand }] },
      { id: "C", state: null, ports: [{ id: "c-in", system: "w", direction: "in", demand: 0 }] },
      { id: "D", state: null, ports: [] },
    ],
    segments: [{ system: "w", from: "a-out", to: "b-in" }],
  }) as unknown as IAutoMovieServiceNetwork;
const defects = (subject: IAutoMovieServiceNetwork): string[][] => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendServiceNetworkCapacity(subject, "$input", out);
  return out.items.map(({ path, expected }): string[] => [path, expected]);
};

void test("reports declared demand over capacity and each node its root does not reach", (): void => {
  assert.deepEqual(defects(network(2)), [
    ["$input.systems[0].capacity", 'system "w" carries 2 of declared demand against a capacity of 1'],
    ["$input.nodes[2]", 'service node "C" is not reached from the root of system "w"'],
  ]);
});

void test("skips reach for a root that is not a node", (): void => {
  assert.deepEqual(defects(network(0.5, "ghost")), []);
});
