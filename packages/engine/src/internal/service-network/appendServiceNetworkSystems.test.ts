import type { IAutoMovieServiceNetwork, IAutoMovieServiceSystem } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { DISCIPLINE_MEDIA } from "./DISCIPLINE_MEDIA";
import { appendServiceNetworkSystems } from "./appendServiceNetworkSystems";
import { positive } from "./positive";

const SYSTEM: IAutoMovieServiceSystem = {
  id: "cold",
  discipline: "plumbing",
  medium: "cold-water",
  unit: "cubic-meter-per-second",
  flow: "from-root",
  root: "main",
  capacity: 1,
} as IAutoMovieServiceSystem;
const defects = (system: Partial<IAutoMovieServiceSystem>, direction: string = "out"): string[][] => {
  const network = {
    systems: [{ ...SYSTEM, ...system }],
    nodes: [
      { id: "main", ports: [{ system: "cold", direction }] },
      { id: "elsewhere", ports: [] },
    ],
  } as unknown as IAutoMovieServiceNetwork;
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendServiceNetworkSystems(network, "$input", out, positive);
  return out.items.map(({ path, expected }): string[] => [path, expected]);
};

void test("admits a system whose medium, unit, flow, capacity and root agree", (): void => {
  assert.deepEqual(defects({}), []);
});

void test("refuses an unknown discipline or a medium its discipline does not carry", (): void => {
  assert.deepEqual(defects({ discipline: "magic" as IAutoMovieServiceSystem["discipline"] }), [
    ["$input.systems[0].discipline", 'unknown service discipline "magic"'],
  ]);
  assert.deepEqual(defects({ medium: "vent-air", unit: "cubic-meter-per-second" })[0], [
    "$input.systems[0].medium",
    `discipline "plumbing" carries one of ${DISCIPLINE_MEDIA.plumbing.join(", ")}, but the system declared "vent-air"`,
  ]);
});

void test("refuses a non-positive capacity", (): void => {
  assert.deepEqual(defects({ capacity: 0 }), [["$input.systems[0].capacity", "system capacity must be > 0, but was 0"]]);
});

void test("refuses a root that does not resolve, carries no port or faces against the flow", (): void => {
  assert.deepEqual(defects({ root: "ghost" }), [["$input.systems[0].root", 'system root node "ghost" does not resolve']]);
  assert.deepEqual(defects({ root: "elsewhere" }), [
    ["$input.systems[0].root", 'system root node "elsewhere" carries no port on system "cold"'],
  ]);
  assert.deepEqual(defects({}, "in"), [
    ["$input.systems[0].root", 'a "from-root" system must be rooted where the medium leaves, but "main" only receives on this system'],
  ]);
  assert.deepEqual(defects({ flow: "to-root" }, "out"), [
    ["$input.systems[0].root", 'a "to-root" system must be rooted where the medium arrives, but "main" only emits on this system'],
  ]);
});
