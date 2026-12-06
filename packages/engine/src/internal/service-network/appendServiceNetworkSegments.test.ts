import type { IAutoMovieServiceNetwork, IAutoMovieServicePenetration, IAutoMovieServiceSegment, IAutoMovieServiceSystem } from "@automovie/interface";

import { serviceEnvironment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceNetwork";
import { withSegment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/withSegment";
import { spatialDistance } from "../built-route/spatialDistance";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceNetworkSegments } from "./appendServiceNetworkSegments";
import { coincident } from "./coincident";
import { portRecords } from "./portRecords";
import { positive } from "./positive";

interface IRun {
  defects: string[][];
  cited: Set<string>;
}
const run = (network: IAutoMovieServiceNetwork): IRun => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  const cited: Set<string> = appendServiceNetworkSegments({
    network,
    environment: serviceEnvironment(),
    systems: new Map(network.systems.map((system: IAutoMovieServiceSystem): [string, IAutoMovieServiceSystem] => [system.id, system])),
    ports: portRecords(network),
    penetrationIds: new Set(network.penetrations.map((sleeve: IAutoMovieServicePenetration): string => sleeve.id)),
    root: "$input",
    out,
    positive,
    coincident,
    distance: spatialDistance,
  });
  return { defects: out.items.map(({ path, expected }): string[] => [path, expected]), cited };
};
const edit = (fields: Partial<IAutoMovieServiceSegment>): IAutoMovieServiceNetwork =>
  withSegment(serviceNetwork(), "cold-run", (segment: IAutoMovieServiceSegment): IAutoMovieServiceSegment => ({ ...segment, ...fields }));

void test("admits the bathhouse runs and returns the sleeves they cite", (): void => {
  const result: IRun = run(serviceNetwork());
  assert.deepEqual(result.defects, []);
  assert.ok(result.cited.has("cold-plant-hall"));
  assert.ok(result.cited.has("cold-bath-hall"));
});

void test("refuses a non-positive radius", (): void => {
  assert.deepEqual(run(edit({ radius: 0 })).defects, [["$input.segments[0].radius", "segment radius must be > 0, but was 0"]]);
});

void test("refuses a sleeve that does not resolve or is cited twice", (): void => {
  assert.deepEqual(run(edit({ penetrations: ["cold-plant-hall", "cold-bath-hall", "ghost"] })).defects, [
    ["$input.segments[0].penetrations[2]", 'service penetration "ghost" does not resolve'],
  ]);
  assert.deepEqual(run(edit({ penetrations: ["cold-plant-hall", "cold-bath-hall", "cold-plant-hall"] })).defects, [
    ["$input.segments[0].penetrations[2]", 'service penetration "cold-plant-hall" is cited twice by the same run'],
  ]);
});

void test("refuses a run that joins one port to itself or an unknown port", (): void => {
  const defects: string[][] = run(edit({ to: "ghost-port" })).defects;
  assert.deepEqual(defects[0], ["$input.segments[0].to", 'service segment to port "ghost-port" does not resolve']);
  assert.ok(
    run(edit({ to: "cold-main-out" })).defects.some(
      ([path, expected]: string[]): boolean => path === "$input.segments[0].to" && expected === "a service segment must join two different ports",
    ),
  );
});
