import { nclose } from "@automovie/config";
import type { IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";

const MATERIAL = { stiffness: 9e9, density: 700, leaves: 0.3, damping: 0.05 } as const;

/** What bends and weighs in a part of one shape carried out along a hinge's +X. */
function beamOf(shape: IAutoMovieModelShape, lies: "x" | "y"): readonly number[] {
  const record = assembleTestModel({
    id: "limb", family: "limb", name: "limb", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "bar", shape }],
    connections: [{ parent: { part: null, turn: lies === "y" ? { z: -90 } : {} },
      child: { part: "bar", align: { [lies]: "min" } } }],
    joints: [{ id: "root", kind: "hinge", at: { part: null }, carries: ["bar"], travel: 20, reverse: 20, beam: MATERIAL }],
    sites: [], materials: [], images: [], fragments: [], lines: [], physics: { mass: 1, material: "wood" },
  });
  const { length, radius, tip, stiffness, density, leaves, drag } = record.model.affordances[0]!.beam!;
  assert.equal(tip, radius);
  assert.ok(nclose(leaves * drag!, MATERIAL.leaves, 1e-12));
  return [length, stiffness * Math.PI * radius ** 2 * radius ** 2 / 4, density * Math.PI * radius ** 2, 2 * radius * drag!];
}

test("a board and a round bar bend, weigh and meet the wind as they are", (): void => {
  const [across, thick, long, round] = [0.1, 0.02, 2, 0.03];
  for (const [found, expected] of [
    [beamOf({ type: "box", width: long, height: across, depth: thick }, "x"),
      [long, MATERIAL.stiffness * across * thick * thick * thick / 12, MATERIAL.density * across * thick, across]],
    [beamOf({ type: "cylinder", height: long, radius: round }, "y"),
      [long, MATERIAL.stiffness * Math.PI * round ** 2 * round ** 2 / 4, MATERIAL.density * Math.PI * round ** 2, 2 * round]],
  ] as const)
    for (const [i, value] of found.entries())
      assert.ok(nclose(value / expected[i]!, 1, 1e-9), `${i}: ${value} for ${expected[i]}`);
});
