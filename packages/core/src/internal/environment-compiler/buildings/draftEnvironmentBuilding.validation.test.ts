import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieEnvironmentOutline,
  IAutoMovieModel,
} from "@automovie/interface";

import { AutoMovieCoreEnvironmentCompiler } from "../../../environment/AutoMovieCoreEnvironmentCompiler";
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

  it("refuses a storey elevation below the stack above the one below", (): void => {
    const base = building([room("a")]);
    const errors = refuse({
      ...base,
      levels: [
        base.levels[0]!,
        {
          id: "upper",
          height: 2.4,
          elevation: 0,
          rooms: [room("a")],
        },
      ],
    });
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.house.content.levels.upper.elevation", 0]],
    );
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

  it("refuses duplicate wall thickness and finish overrides", (): void => {
    const south = {
      from: { x: 0, z: 0 },
      to: { x: 4, z: 0 },
    } as const;
    const base = building([room("a")]);
    const errors = refuse({
      ...base,
      levels: [
        {
          ...base.levels[0]!,
          walls: [
            {
              from: "a",
              to: null,
              edge: south,
              thickness: 0.25,
              finish: { color: "#808080" },
            },
            {
              from: "a",
              to: null,
              edge: south,
              thickness: 0.3,
              finish: { color: "#909090" },
            },
          ],
        },
      ],
    });
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.house.content.levels.ground.walls.1.thickness",
        "entries.house.content.levels.ground.walls.1.finish",
      ],
    );
  });

  it("refuses an invalid wall material", (): void => {
    const errors = refuse({
      ...building([room("a")]),
      finish: { color: "#c0c0c0", material: "wooden" as never },
    });
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.house.content.finish"],
    );
    assert.match(errors[0]!.reason, /material "wooden" is unknown/);
  });

  it("refuses an invalid wall override finish", (): void => {
    const base = building([room("a")]);
    const errors = refuse({
      ...base,
      levels: [
        {
          ...base.levels[0]!,
          walls: [
            {
              from: "a",
              to: null,
              edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
              finish: { color: "red" },
            },
          ],
        },
      ],
    });
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["entries.house.content.levels.ground.walls.0.finish"],
    );
    assert.match(errors[0]!.reason, /sRGB color/);
  });

  it("refuses metallic finishes outside 0 to 1 at building and wall paths", (): void => {
    const base = building([room("a")]);
    const whole = refuse({
      ...base,
      finish: { color: "#c0c0c0", metallic: 1.1 },
    });
    assert.deepEqual(
      whole.map(({ path }) => path),
      ["entries.house.content.finish"],
    );
    assert.match(whole[0]!.reason, /metallic of 1\.1 lies outside 0 to 1/);
    const wall = refuse({
      ...base,
      levels: [
        {
          ...base.levels[0]!,
          walls: [
            {
              from: "a",
              to: null,
              edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
              finish: { color: "#c0c0c0", metallic: -0.1 },
            },
          ],
        },
      ],
    });
    assert.deepEqual(
      wall.map(({ path }) => path),
      ["entries.house.content.levels.ground.walls.0.finish"],
    );
    assert.match(wall[0]!.reason, /metallic of -0\.1 lies outside 0 to 1/);
  });

  it("refuses invalid void and model opening fills and invalid fill branches", (): void => {
    const south = {
      from: { x: 0, z: 0 },
      to: { x: 4, z: 0 },
    } as const;
    const empty: IAutoMovieModel = {
      id: "empty",
      name: "empty",
      origin: "generated",
      parts: [],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    };
    const errors = refuse(
      building([room("a")], [
        {
          id: "void",
          kind: "passage",
          wall: { from: "a", to: null, edge: south },
          fill: { type: "void", width: 0, height: -1 },
        },
        {
          id: "model",
          kind: "window",
          wall: { from: "a", to: null, edge: south },
          fill: {
            type: "model",
            model: { type: "compiled", model: empty },
          },
        },
        {
          id: "branch",
          kind: "window",
          wall: { from: "a", to: null, edge: south },
          fill: {
            type: "sliding",
            width: 1,
            height: 2,
          } as unknown as IAutoMovieEnvironmentOpeningFill,
        },
      ]),
    );
    assert.deepEqual(
      errors.map(({ path }) => path),
      [
        "entries.house.content.levels.ground.openings.void.fill.width",
        "entries.house.content.levels.ground.openings.void.fill.height",
        "entries.house.content.levels.ground.openings.model.fill.model",
        "entries.house.content.levels.ground.openings.branch.fill.type",
      ],
    );
    assert.equal(errors[0]!.value, 0);
    assert.equal(errors[1]!.value, -1);
    assert.equal(errors[2]!.value, "empty");
    assert.equal(errors[3]!.value, "sliding");
  });

  it("refuses a building with no rooms or levels", (): void => {
    const noRooms = refuse(building([]));
    assert.deepEqual(
      noRooms.map(({ path }) => path),
      ["entries.house.content.levels.ground.rooms"],
    );
    const base = building([room("a")]);
    const noLevels = refuse({ ...base, levels: [] });
    assert.deepEqual(
      noLevels.map(({ path }) => path),
      ["entries.house.content.levels"],
    );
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
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "yard",
    entries: [{ id: "house", content }],
  });
  assert.ok(!result.success);
  return result.errors;
}
