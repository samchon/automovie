import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
} from "@automovie/interface";
import { indexServicePorts } from "./indexServicePorts";
import { portOwners } from "./portOwners";
import { portRecords } from "./portRecords";

test("the shared port index keeps declaration order and the original first records", () => {
  const firstPort: IAutoMovieServicePort = port("shared", 1);
  const first: IAutoMovieServiceNode = node("first", [
    firstPort,
    port("first-only", 2),
  ]);
  const secondPort: IAutoMovieServicePort = port("second-only", 4);
  const second: IAutoMovieServiceNode = node("second", [
    port("shared", 3),
    secondPort,
  ]);
  const network: IAutoMovieServiceNetwork = {
    version: 1,
    id: "network",
    units: "meter",
    environment: "building",
    media: [],
    systems: [],
    nodes: [first, second],
    segments: [],
    penetrations: [],
    zones: [],
  };
  assert.deepEqual(
    [...indexServicePorts(network, (owner, record) => [owner.id, record.demand])],
    [
      ["shared", ["first", 1]],
      ["first-only", ["first", 2]],
      ["second-only", ["second", 4]],
    ],
  );
  const owners: Map<string, IAutoMovieServiceNode> = portOwners(network);
  const records: Map<string, IAutoMovieServicePort> = portRecords(network);
  assert.deepEqual([...owners.keys()], ["shared", "first-only", "second-only"]);
  assert.deepEqual([...records.keys()], ["shared", "first-only", "second-only"]);
  assert.equal(owners.get("shared"), first);
  assert.equal(owners.get("second-only"), second);
  assert.equal(records.get("shared"), firstPort);
  assert.equal(records.get("second-only"), secondPort);
});

function node(
  id: string,
  ports: IAutoMovieServicePort[],
): IAutoMovieServiceNode {
  return {
    id,
    kind: "fixture",
    space: "room",
    element: null,
    position: { x: 0, y: 0, z: 0 },
    ports,
    state: null,
    maintenance: null,
  };
}

function port(id: string, demand: number): IAutoMovieServicePort {
  return {
    id,
    system: "supply",
    medium: "cold-water",
    direction: "in",
    unit: "cubic-meter-per-second",
    demand,
    section: null,
    position: { x: 0, y: 0, z: 0 },
  };
}
