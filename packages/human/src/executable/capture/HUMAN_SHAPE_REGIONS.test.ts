import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ASSEMBLY } from "../../internal/profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../../internal/profile-loft/IHumanSkinNode";
import type { IHumanMouth } from "../../internal/profile-loft/face/IHumanMouth";
import { HUMAN_SHAPE_REGIONS } from "./HUMAN_SHAPE_REGIONS";
import { selectHumanShape } from "./selectHumanShape";

/** The lips meet at the origin, with the teeth 9 mm behind them. */
const MOUTH: IHumanMouth = {
  half: 25,
  middle: () => 0,
  border: (_, lip) => [lip === "upper" ? 5 : -5, 0],
  beside: (left, height) => Math.max(0, Math.abs(left) - 25, Math.abs(height) - 5),
  breadth: 3,
  lap: 2,
  under: 1,
  contact: () => [0, 0],
  slit: { cut: 1, open: { from: 0.4, to: 0.7 }, front: () => 6, behind: () => 9 },
};

test("the same head is inspected across seating, throat joining and sealing", (): void => {
  const before = HUMAN_SHAPE_REGIONS["shape.skull.beforeSeat"]!;
  const after = HUMAN_SHAPE_REGIONS["shape.skull"]!;
  assert.deepEqual(before.parts, after.parts);
  assert.equal(before.beforeSeat, true);
  assert.equal(after.beforeSeat, undefined);
  const lined = HUMAN_SHAPE_REGIONS["shape.neck.lined"]!;
  const sealed = HUMAN_SHAPE_REGIONS["shape.neck.sealed"]!;
  assert.deepEqual(lined.parts, ["trunk", ...HUMAN_SHAPE_REGIONS["shape.head"]!.parts]);
  assert.deepEqual(lined.parts, sealed.parts);
  assert.equal(lined.finish, undefined);
  assert.equal(sealed.finish, HUMAN_SHAPE_REGIONS.shape!.finish);
  for (const region of Object.values(HUMAN_SHAPE_REGIONS))
    assert.ok(selectHumanShape(HUMAN_SKIN_ASSEMBLY, region.parts));
});

test("the mouth opens through the head before lining and closes only on the finished skin", (): void => {
  // Keep just the carrier and both cutters from the production assembly.
  const available: Set<string> = new Set(["head", "lipSlit", "mouth.sac"]);
  const walls = Float64Array.of(0, 0.001, 0, 0, -0.001, 0, -0.009, 0.001, 0);
  for (const name of ["shape.head.nostrils", "shape.head.slit", "shape.head.lined", "shape.head", "shape"]) {
    const region = HUMAN_SHAPE_REGIONS[name]!;
    const kept = new Set(region.parts.filter((part) => available.has(part)));
    const node: IHumanSkinNode = selectHumanShape(HUMAN_SKIN_ASSEMBLY, kept);
    if (name === "shape.head.nostrils") assert.equal(node, "head");
    else {
      assert.ok(typeof node !== "string" && node.type === "difference");
      assert.deepEqual(node.children, name === "shape.head.slit"
        ? ["head", "lipSlit"]
        : ["head", {
            type: "union", radius: { share: 1 / 25, of: ["lips"] }, children: ["lipSlit", "mouth.sac"],
          }]);
    }
    const positions: Float64Array = walls.slice();
    region.finish?.(MOUTH, positions);
    if (name === "shape.head" || name === "shape") {
      assert.ok(positions[1]! > 0 && positions[1]! < 0.00001);
      assert.equal(positions[4], -positions[1]!);
      assert.deepEqual(positions.subarray(6), walls.subarray(6));
    } else assert.deepEqual(positions, walls);
  }
});
