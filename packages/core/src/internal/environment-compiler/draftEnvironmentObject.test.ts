import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { vclose } from "@automovie/config";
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

  it("places a stated space and its height in the entry's frame", (): void => {
    const content: IAutoMovieEnvironmentObject = {
      type: "object",
      model: { type: "compiled", model: MODEL },
      space: {
        id: "floor",
        surfaces: [
          {
            id: "deck",
            kind: "floor",
            polygon: [
              { x: 0, y: 0, z: 0 },
              { x: 1, y: 0, z: 0 },
              { x: 1, y: 0, z: 1 },
              { x: 0, y: 0, z: 1 },
            ],
            height: { kind: "constant", value: 1 },
          },
        ],
        walkable: ["deck"],
      },
    };
    const result = compileEnvironment(
      {
        id: "yard",
        entries: [
          {
            id: "room",
            content,
            place: {
              offset: { x: 2, y: 3, z: 4 },
              turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
            },
          },
        ],
      },
      createEnvironmentMemory(),
    );
    assert.ok(result.success, JSON.stringify(result));
    const space = result.value.stage.space!;
    const deck = space.surfaces.find(
      ({ id }) => id === "yard/room/floor/deck",
    )!;
    assert.equal(deck.height?.kind, "constant");
    if (deck.height?.kind === "constant") assert.equal(deck.height.value, 4);
    assert.ok(vclose(deck.polygon[0]!, { x: 2, y: 0, z: 4 }, 1e-12));
    assert.ok(vclose(deck.polygon[2]!, { x: 3, y: 0, z: 3 }, 1e-12));
    assert.ok(space.walkable.includes("yard/room/floor/deck"));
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
