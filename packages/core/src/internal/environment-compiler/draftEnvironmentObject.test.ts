import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type {
  IAutoMovieEnvironmentObject,
  IAutoMovieModel,
} from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";
import { buildEnvironmentSolid } from "./buildEnvironmentSolid";
import { compileEnvironment } from "./compileEnvironment";
import { createEnvironmentMemory } from "./createEnvironmentMemory";
import { layEnvironmentPlate } from "./layEnvironmentPlate";

describe("draftEnvironmentObject", (): void => {
  it("refuses a space that is no valid space", (): void => {
    const content: IAutoMovieEnvironmentObject = {
      type: "object",
      model: { type: "compiled", model: MODEL },
      space: { id: "floor", surfaces: [], walkable: ["missing"] },
    };
    const result = compileEnvironment(
      { id: "yard", entries: [{ id: "room", content }] },
      createEnvironmentMemory(),
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ path }) => path),
      ["entries.room.content.space $input.walkable[0]"],
    );
  });

  it("refuses an anchor whose frame is not rigid", (): void => {
    const content: IAutoMovieEnvironmentObject = {
      type: "object",
      model: { type: "compiled", model: MODEL },
      anchors: {
        seat: {
          position: { x: Number.NaN, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    };
    const result = compileEnvironment(
      { id: "yard", entries: [{ id: "room", content }] },
      createEnvironmentMemory(),
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ path }) => path),
      ["entries.room.content.anchors.seat"],
    );
  });

  it("refuses non-unit and non-finite anchor rotations", (): void => {
    for (const rotation of [
      { x: 0, y: 0, z: 0, w: 2 },
      { x: Number.NaN, y: 0, z: 0, w: 1 },
    ]) {
      const content: IAutoMovieEnvironmentObject = {
        type: "object",
        model: { type: "compiled", model: MODEL },
        anchors: {
          seat: { position: { x: 0, y: 0, z: 0 }, rotation },
        },
      };
      const result = compileEnvironment(
        { id: "yard", entries: [{ id: "room", content }] },
        createEnvironmentMemory(),
      );
      assert.ok(!result.success);
      assert.deepEqual(
        result.errors.map(({ path }) => path),
        ["entries.room.content.anchors.seat"],
      );
      assert.match(result.errors[0]!.reason, /rotation|finite/);
    }
  });

  it("refuses non-unit and non-finite object place turns", (): void => {
    const content: IAutoMovieEnvironmentObject = {
      type: "object",
      model: { type: "compiled", model: MODEL },
    };
    for (const turn of [
      { x: 0, y: 0, z: 0, w: 2 },
      { x: Number.NaN, y: 0, z: 0, w: 1 },
    ]) {
      const result = compileEnvironment(
        {
          id: "yard",
          entries: [{ id: "room", content, place: { turn } }],
        },
        createEnvironmentMemory(),
      );
      assert.ok(!result.success);
      assert.deepEqual(
        result.errors.map(({ path }) => path),
        ["entries.room.place.turn"],
      );
    }
  });
});

function block(): IAutoMovieModel {
  const region = triangulateRegion(
    [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ],
    [],
    "block",
  );
  assert.ok(region.success);
  return buildEnvironmentSolid("block", "block", { color: "#808080" }, [
    layEnvironmentPlate("solid", region.value, 0, 1),
  ]);
}

const MODEL: IAutoMovieModel = block();
