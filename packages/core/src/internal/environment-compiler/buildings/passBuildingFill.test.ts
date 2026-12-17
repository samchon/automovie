import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieModelPart } from "@automovie/interface";

import { triangulateRegion } from "../../planar-region/triangulateRegion";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { layEnvironmentPlate } from "../layEnvironmentPlate";
import type { IBuildingFill } from "./IBuildingFill";
import type { IBuildingLeaf } from "./IBuildingLeaf";
import { passBuildingFill } from "./passBuildingFill";

describe("passBuildingFill", (): void => {
  it("blocks a doorway with the closed leaf and frees it at a quarter turn", (): void => {
    const leaves = [leaf([PANEL])];
    assert.equal(pass(leaves, 0), false);
    assert.equal(pass(leaves, Math.PI / 4), false);
    assert.equal(pass(leaves, Math.PI / 2), true);
  });

  it("leaves the space between the leaf and its lever free", (): void => {
    // Open, the lever stands at x = 0.06 to 0.08 and z = 0.75 to 0.85, past the
    // wall, while the hull of panel and lever together enters the wall.
    const lever = box("lever", [0.75, 0.85], [0.95, 1.05], [-0.08, -0.06]);
    assert.equal(pass([leaf([PANEL, lever])], Math.PI / 2), true);
  });

  it("is blocked by a part that stands in the wall, but not by one above", (): void => {
    const bar = (y: readonly [number, number]) =>
      box("bar", [0.01, 0.04], y, [-0.2, 0]);
    assert.equal(pass([leaf([PANEL, bar([1, 1.1])])], Math.PI / 2), false);
    assert.equal(pass([leaf([PANEL, bar([2, 2.1])])], Math.PI / 2), true);
  });
});

/** Whether a doorway of 0.9 by 2 m in a wall of 0.1 m is free. */
function pass(leaves: readonly IBuildingLeaf[], value: number): boolean {
  const clear: IBuildingFill.IClear = {
    center: 0.45,
    foot: 0,
    width: 0.9,
    height: 2,
  };
  return passBuildingFill(leaves, [{ panel: "hinge", value }], clear, 0.1);
}

type Part = Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">;

/** A leaf that hangs at the origin and opens toward +Z. */
function leaf(parts: Part[]): IBuildingLeaf {
  return {
    joint: "hinge",
    parent: null,
    model: buildEnvironmentSolid("leaf", "leaf", { color: "#805030" }, parts),
    origin: { x: 0, y: 0, z: 0 },
    width: 0.9,
    height: 2,
    motion: {
      kind: "revolute",
      axis: { x: 0, y: -1, z: 0 },
      pivot: { x: 0, y: 0, z: 0 },
      min: 0,
      max: Math.PI / 2,
    },
  };
}

function box(
  id: string,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
): Part {
  const region = triangulateRegion(
    [
      { x: x[0], y: z[0] },
      { x: x[1], y: z[0] },
      { x: x[1], y: z[1] },
      { x: x[0], y: z[1] },
    ],
    [],
    id,
  );
  assert.ok(region.success);
  return layEnvironmentPlate(id, region.value, y[0], y[1] - y[0]);
}

const PANEL: Part = box("panel", [0, 0.9], [0, 2], [0, 0.04]);
