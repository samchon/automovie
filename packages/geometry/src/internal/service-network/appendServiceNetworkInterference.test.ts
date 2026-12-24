import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieServiceNetwork } from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";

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
  const out: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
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

test("clashes come before obstructions, each in declaration order", () => {
  const panel = {
    id: "panel", position: { x: 2, y: 1, z: 0 }, ports: [],
    maintenance: { min: { x: -0.5, y: -1, z: -0.5 }, max: { x: 0.5, y: 0, z: 0.5 } },
  };
  const network = { nodes: [panel], segments: [run("a", "p", "q", 0), run("b", "s", "t", 0.1)] };
  assert.deepEqual(defects(network), [
    ["physics", "$input.segments[0].route", 'run "a" occupies the same volume as run "b"'],
    ["physics", "$input.nodes[0].maintenance", 'run "a" obstructs the maintenance envelope of service node "panel"'],
    ["physics", "$input.nodes[0].maintenance", 'run "b" obstructs the maintenance envelope of service node "panel"'],
  ]);
});

test("a slanted run obstructs an envelope by its own shape and not by its box", () => {
  const panel = {
    id: "panel", position: { x: 0, y: 0, z: 0 }, ports: [],
    maintenance: { min: { x: 0, y: 0, z: -1 }, max: { x: 1, y: 1, z: 1 } },
  };
  // The line x + y = 2 + c passes the corner (1, 1) at c / sqrt 2.
  const slanted = (distance: number) => {
    const sum: number = 2 + distance * Math.SQRT2;
    return { ...run("a", "p", "q", 0), route: [{ x: sum, y: 0, z: 0 }, { x: 0, y: sum, z: 0 }] };
  };
  assert.deepEqual(defects({ nodes: [panel], segments: [slanted(0.1 + 1e-6)] }), []);
  assert.deepEqual(defects({ nodes: [panel], segments: [slanted(0.1 - 1e-6)] }), [
    ["physics", "$input.nodes[0].maintenance", 'run "a" obstructs the maintenance envelope of service node "panel"'],
  ]);
});
