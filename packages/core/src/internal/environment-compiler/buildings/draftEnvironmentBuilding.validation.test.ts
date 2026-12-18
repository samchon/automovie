import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOutline,
} from "@automovie/interface";

import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";

describe("draftEnvironmentBuilding validation", (): void => {
  it("refuses nonpositive wall, slab and storey heights before geometry", (): void => {
    const base = building([room("a")]);
    const errors = refuse({
      ...base,
      wallThickness: 0,
      slabThickness: Number.NaN,
      levels: [
        {
          ...base.levels[0]!,
          height: 0,
        },
      ],
    });
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.house.content.wallThickness",
        "entries.house.content.slabThickness",
        "entries.house.content.levels.ground.height",
      ],
    );
  });

  it("drafts equal buildings once and places both", (): void => {
    const content = building([room("a")]);
    const memory = createEnvironmentMemory();
    const result = compileEnvironment(
      {
        id: "yard",
        entries: [
          { id: "one", content },
          { id: "two", content, place: { offset: { x: 10, y: 0, z: 0 } } },
        ],
      },
      memory,
    );
    assert.ok(result.success, JSON.stringify(result));
    assert.equal(memory.drafts.size, 1);
    assert.ok(result.value.anchors["one/ground/a"]);
    assert.ok(result.value.anchors["two/ground/a"]);
  });

  it("refuses repeated storey and room names", (): void => {
    const rooms = refuse(building([room("a"), room("a")]));
    assert.deepEqual(
      rooms.map(({ path }) => path),
      ["entries.house.content.levels.ground.rooms.a"],
    );
    const base = building([room("a")]);
    const levels = refuse({
      ...base,
      levels: [
        base.levels[0]!,
        {
          id: "ground",
          height: 2.5,
          rooms: [room("a")],
        },
      ],
    });
    assert.deepEqual(
      levels.map(({ path }) => path),
      ["entries.house.content.levels.ground"],
    );
  });

  it("refuses repeated names, empty kinds, negative sills and bad wall edges", (): void => {
    const east = {
      from: { x: 0, z: 0 },
      to: { x: 4, z: 0 },
    } as const;
    const errors = refuse(
      building([room("a")], [
        {
          id: "a",
          kind: "door",
          wall: { from: "a", to: null, edge: east },
          along: { align: "center", offset: 1.1 },
          fill: { type: "void", width: 1, height: 2 },
        },
        {
          id: "door",
          kind: "",
          wall: { from: "a", to: null, edge: east },
          along: { align: "center", offset: -1.1 },
          fill: { type: "void", width: 1, height: 2 },
        },
        {
          id: "window",
          kind: "window",
          wall: { from: "a", to: null, edge: east },
          along: { align: "center" },
          sill: -1,
          fill: { type: "void", width: 1, height: 2 },
        },
        {
          id: "edge",
          kind: "passage",
          wall: {
            from: "a",
            to: null,
            edge: {
              from: { x: Number.NaN, z: 0 },
              to: { x: 4, z: Number.NaN },
            },
          },
          fill: { type: "void", width: 1, height: 2 },
        },
      ]),
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.house.content.levels.ground.openings.a",
        "entries.house.content.levels.ground.openings.door",
        "entries.house.content.levels.ground.openings.window.sill",
        "entries.house.content.levels.ground.openings.edge.wall.edge.from.x",
        "entries.house.content.levels.ground.openings.edge.wall.edge.to.z",
      ],
      JSON.stringify(errors.map(({ path, reason, value }) => ({ path, reason, value })), null, 2),
    );
    assert.match(errors[0]!.reason, /already has a room or opening "a"/);
    assert.match(errors[1]!.reason, /kind is empty/);
    assert.equal(errors[2]!.value, -1);
    assert.ok(Number.isNaN(Number(errors[3]!.value)));
    assert.ok(Number.isNaN(Number(errors[4]!.value)));
  });
});

const STUDY: IAutoMovieEnvironmentOutline = {
  type: "rectangle",
  x: 0,
  z: 0,
  width: 4,
  depth: 3,
};

function room(id: string) {
  return { id, outline: STUDY };
}

function building(
  rooms: readonly { id: string; outline: IAutoMovieEnvironmentOutline }[],
  openings: readonly NonNullable<
    IAutoMovieEnvironmentLevel["openings"]
  >[number][] = [],
): IAutoMovieEnvironmentBuilding {
  return {
    type: "building",
    wallThickness: 0.2,
    slabThickness: 0.1,
    finish: { color: "#c0c0c0" },
    levels: [{ id: "ground", height: 2.5, rooms, openings }],
  };
}

function refuse(content: IAutoMovieEnvironmentBuilding) {
  const result = compileEnvironment(
    { id: "yard", entries: [{ id: "house", content }] },
    createEnvironmentMemory(),
  );
  assert.ok(!result.success);
  return result.errors;
}
