import type { IAutoMovieBuiltEnvironment, IAutoMovieServiceNetwork, IAutoMovieServiceSegment } from "@automovie/interface";

import { serviceEnvironment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import { sleeve } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/sleeve";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceCrossings } from "./appendServiceCrossings";

// From the plant (x 7..10) into the hall (x 4..7).
const SEGMENT = {
  penetrations: [] as string[],
  route: [
    { x: 8, y: 1, z: 1 },
    { x: 8, y: 1, z: 2 },
    { x: 5, y: 1, z: 2 },
  ],
} as IAutoMovieServiceSegment;
const defects = (environment: IAutoMovieBuiltEnvironment, segment: IAutoMovieServiceSegment, network: object = { penetrations: [] }): unknown[][] => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendServiceCrossings(network as IAutoMovieServiceNetwork, environment, segment, "p", out);
  return out.items.map(({ path, expected, value }): unknown[] => [path, expected, value]);
};

void test("refuses a run that leaves its space without citing a sleeve", (): void => {
  assert.deepEqual(defects(serviceEnvironment(), SEGMENT), [
    [
      "p.penetrations",
      "a run crossing between logical spaces plant, hall at route point 2 must cite a penetration on a boundary of one of them",
      ["plant", "hall"],
    ],
  ]);
});

void test("admits a crossing covered by a cited sleeve on a boundary of either space", (): void => {
  const network = { penetrations: [sleeve({ id: "s", boundary: "hall-plant" })] };
  assert.deepEqual(defects(serviceEnvironment(), { ...SEGMENT, penetrations: ["s"] }, network), []);
});

void test("checks nothing in a building without located spaces", (): void => {
  const environment: IAutoMovieBuiltEnvironment = { ...serviceEnvironment(), spaces: [{ id: "works", kind: "building", parent: null, cells: [] }] };
  assert.deepEqual(defects(environment, SEGMENT), []);
});
