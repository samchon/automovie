import type { IAutoMovieBuiltEnvironment, IAutoMovieServiceNetwork, IAutoMovieServiceNode, IAutoMovieServicePort, IAutoMovieServiceSystem } from "@automovie/interface";

import { serviceEnvironment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceNetwork";
import { withNode } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/withNode";
import { withPort } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/withPort";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceNetworkNodes } from "./appendServiceNetworkNodes";
import { nonNegative } from "./nonNegative";
import { positive } from "./positive";

interface IRun {
  defects: string[][];
  portPaths: Map<string, string>;
}
const run = (network: IAutoMovieServiceNetwork, seen: string[] = []): IRun => {
  const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  const portPaths: Map<string, string> = new Map();
  appendServiceNetworkNodes({
    network,
    environment,
    spaceIds: new Set(environment.spaces.map((space): string => space.id)),
    elementIds: new Set(environment.elements.map((element): string => element.id)),
    systems: new Map(network.systems.map((system: IAutoMovieServiceSystem): [string, IAutoMovieServiceSystem] => [system.id, system])),
    portPaths,
    seenPorts: new Set(seen),
    root: "$input",
    out,
    positive,
    nonNegative,
  });
  return { defects: out.items.map(({ path, expected }): string[] => [path, expected]), portPaths };
};

void test("admits the bathhouse fittings and records each port's first path", (): void => {
  const result: IRun = run(serviceNetwork());
  assert.deepEqual(result.defects, []);
  assert.equal(result.portPaths.get("cold-main-out"), "$input.nodes[0].ports[0]");
});

void test("refuses an unknown kind and a node outside its space", (): void => {
  const network: IAutoMovieServiceNetwork = withNode(serviceNetwork(), "cold-main", (node: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
    ...node,
    kind: "magic" as IAutoMovieServiceNode["kind"],
    position: { x: 1, y: 1, z: 1 },
  }));
  assert.deepEqual(run(network).defects, [
    ["$input.nodes[0].kind", 'unknown service node kind "magic"'],
    ["$input.nodes[0].position", 'service node "cold-main" stands outside logical space "plant"'],
  ]);
});

void test("refuses an element or space that does not resolve", (): void => {
  const network: IAutoMovieServiceNetwork = withNode(serviceNetwork(), "cold-main", (node: IAutoMovieServiceNode): IAutoMovieServiceNode => ({
    ...node,
    element: "ghost",
  }));
  assert.deepEqual(run(network).defects, [
    ["$input.nodes[0].element", 'service node element "ghost" does not resolve in built environment "bathhouse"'],
  ]);
});

void test("refuses a port whose medium differs from its system's or whose id repeats", (): void => {
  const network: IAutoMovieServiceNetwork = withPort(serviceNetwork(), "cold-main-out", (port: IAutoMovieServicePort): IAutoMovieServicePort => ({
    ...port,
    medium: "hot-water",
  }));
  assert.deepEqual(run(network).defects, [
    ["$input.nodes[0].ports[0].medium", 'a port on system "cold" must carry "cold-water", but declared "hot-water"'],
  ]);
  assert.deepEqual(run(serviceNetwork(), ["cold-main-out"]).defects, [
    ["$input.nodes[0].ports[0].id", 'service port id "cold-main-out" must be unique across the network'],
  ]);
});

void test("refuses a negative demand and a non-positive section", (): void => {
  const network: IAutoMovieServiceNetwork = withPort(serviceNetwork(), "cold-main-out", (port: IAutoMovieServicePort): IAutoMovieServicePort => ({
    ...port,
    demand: -1,
    section: 0,
  }));
  assert.deepEqual(run(network).defects, [
    ["$input.nodes[0].ports[0].demand", "port demand must be >= 0, but was -1"],
    ["$input.nodes[0].ports[0].section", "port section must be > 0, but was 0"],
  ]);
});
