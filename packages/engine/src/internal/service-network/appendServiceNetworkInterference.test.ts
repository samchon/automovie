import type { IAutoMovieServiceNetwork } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceNetworkInterference } from "./appendServiceNetworkInterference";

const run = (id: string, from: string, to: string, y: number) => ({
  id,
  from,
  to,
  radius: 0.1,
  route: [
    { x: 0, y, z: 0 },
    { x: 4, y, z: 0 },
  ],
});
const defects = (network: object): string[][] => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendServiceNetworkInterference(network as IAutoMovieServiceNetwork, "$input", out);
  return out.items.map(({ kind, path, expected }): string[] => [kind, path, expected]);
};

void test("reports two runs in one volume at the first run's route", (): void => {
  assert.deepEqual(defects({ nodes: [], segments: [run("far", "p", "q", 9), run("a", "p1", "p2", 0), run("b", "p3", "p4", 0.1)] }), [
    ["physics", "$input.segments[1].route", 'run "a" occupies the same volume as run "b"'],
  ]);
});

void test("reports a run through a node's maintenance envelope unless it ends on the node", (): void => {
  const panel = (ports: object[]) => ({
    id: "panel",
    position: { x: 2, y: 1, z: 0 },
    maintenance: { min: { x: -0.5, y: -1, z: -0.5 }, max: { x: 0.5, y: 0, z: 0.5 } },
    ports,
  });
  assert.deepEqual(defects({ nodes: [panel([])], segments: [run("a", "p1", "p2", 0)] }), [
    ["physics", "$input.nodes[0].maintenance", 'run "a" obstructs the maintenance envelope of service node "panel"'],
  ]);
  assert.deepEqual(defects({ nodes: [panel([{ id: "p2" }])], segments: [run("a", "p1", "p2", 0)] }), []);
});
