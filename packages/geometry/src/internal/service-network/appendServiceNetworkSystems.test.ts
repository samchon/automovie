import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieServiceNetwork, IAutoMovieServiceSystem } from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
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
const defects = (
  system: Partial<IAutoMovieServiceSystem>,
  direction: string = "out",
  media: IAutoMovieServiceNetwork["media"] = [{ id: "cold-water", units: ["cubic-meter-per-second"], liquid: true }],
): string[][] => {
  const network = {
    media,
    systems: [{ ...SYSTEM, ...system }],
    nodes: [
      { id: "main", ports: [{ system: "cold", direction }] },
      { id: "elsewhere", ports: [] },
    ],
  } as unknown as IAutoMovieServiceNetwork;
  const out: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  appendServiceNetworkSystems(network, "$input", out, positive);
  return out.items.map(({ path, expected }): string[] => [path, expected]);
};

void test("admits a system whose medium, unit, flow, capacity and root agree", (): void => {
  assert.deepEqual(defects({}), []);
});

void test("carries any declared medium in any unit it states, for any discipline", (): void => {
  const grain: IAutoMovieServiceNetwork["media"] = [{ id: "grain", units: ["kilogram-per-second"], liquid: false }];
  assert.deepEqual(defects({ discipline: "mill", medium: "grain", unit: "kilogram-per-second" }, "out", grain), []);
});

void test("refuses a medium the network does not declare and a unit its medium does not state", (): void => {
  assert.deepEqual(defects({ medium: "steam" }), [
    ["$input.systems[0].medium", 'service medium "steam" is not declared by the network'],
  ]);
  assert.deepEqual(defects({ unit: "watt" }), [
    ["$input.systems[0].unit", 'medium "cold-water" is measured in cubic-meter-per-second, but the system declared "watt"'],
  ]);
});

void test("refuses a medium declared twice or without a unit", (): void => {
  const water = { id: "cold-water", units: ["cubic-meter-per-second"], liquid: true };
  assert.deepEqual(defects({}, "out", [water, { id: "cold-water", units: [], liquid: true }]), [
    ["$input.media[1].id", 'service medium id "cold-water" must be unique'],
    ["$input.media[1].units", 'service medium "cold-water" must state a unit it is measured in'],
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
