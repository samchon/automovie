import {
  AutoMovieEnvironmentDefaults, AutoMovieEnvironmentFeature,
  AutoMovieEnvironmentRoom,
} from "@automovie/environments";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { requireFixture } from "./requireFixture";
import { compileEnvironment } from "./compileEnvironment";
import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import {
  AutoMovieArchetypeMirror,
  AutoMovieArchetypePart,
  AutoMovieArchetypeRock,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeTable,
  AutoMovieArchetypeTree,
} from "@automovie/archetypes";

describe("AutoMovieEnvironmentLayout support report", (): void => {
  const create = compileEnvironment;
  const level = (): IAutoMovieEnvironmentContent =>

      AutoMovieEnvironmentFeature.terrain({
        width: 20, depth: 20, tolerance: 0.01, relief: { type: "plane" }, finish: { color: "#85846a" },
      });
  const status = (
    environment: IAutoMovieCompiledEnvironment,
    node: string,
  ): IAutoMovieSetPieceSupport | undefined =>
    requireFixture(environmentCompiler.environment.supportReport(environment)).find(
      (entry: IAutoMovieSetPieceSupport): boolean => entry.node === node,
    );
  const mirror = AutoMovieArchetypePart.use(AutoMovieArchetypeMirror.part({ kind: "wall", bottom: 1.016, mass: 9 }), { seed: 1019 });

  test("rests every supplied cafe piece on a terrain pad's ground", (): void => {
    const furniture = [
      ["counter", 0, -3], ["table-1", -2, 0], ["table-2", 2, 0],
      ["seat-1", -2, -1], ["seat-2", -2, 1], ["seat-3", 2, -1], ["seat-4", 2, 1],
    ] as const;
    const set: IAutoMovieCompiledEnvironment = requireFixture(
      create({
        id: "set",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            type: "place", content:
              AutoMovieEnvironmentFeature.terrain({
                width: 40,
                depth: 20,
                tolerance: 0.01,
                relief: { type: "plane" },
                finish: { color: "#85846a" },
                pads: [
                  {
                    id: "plaza",
                    area: {
                      type: "outline",
                      outline: {
                        type: "polygon",
                        vertices: [
                          { x: 2, z: 2 },
                          { x: 18, z: 2 },
                          { x: 18, z: 18 },
                          { x: 2, z: 18 },
                        ],
                      },
                    },
                    height: { type: "local", height: 0.5 },
                    grade: {
                      margin: 0.5,
                      cut: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                      fill: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                    },
                  },
                ],
                amenities: [{ id: "cafe", at: { x: 10, z: 10 } }],
              }),
          },
          {
            id: "cafe",
            place: { on: ["land", "amenities", "cafe"] },
            type: "place", content: AutoMovieEnvironmentRoom.furnishedRoom({
              room: { type: "size", width: 10, depth: 8 },
              pieces: furniture.map(([id, x, z]) => ({
                id, relation: { type: "at", at: { x, z } },
                model: {
                  type: "leaf", ports: {}, element: {
                    shape: { type: "box", width: 0.6, height: 0.75, depth: 0.6 },
                    weight: { type: "measured", kg: 10 }, material: "wood",
                  },
                },
              })),
            }),
          },
        ],
      }),
    );
    const cafe: IAutoMovieSetPieceSupport[] = requireFixture(environmentCompiler.environment.supportReport(set)).filter(({ node }) =>
      node.startsWith("set/cafe/"),
    );
    // One counter and two tables with two chairs each.
    assert.equal(cafe.length, 7);
    const ids = furniture.map(([id]) => `set/cafe/${id}`);
    assert.deepEqual(cafe.map(({ node }) => node), ids);
    const placed = set.placements.filter(({ path }) => path[0] === "cafe");
    assert.deepEqual(placed.map(({ path }) => path), furniture.map(([id]) => ["cafe", id]));
    const pad = environmentAnchor(set, "land", "amenities", "cafe").position;
    assert.ok(Math.abs(pad.y - 0.5) <= 1e-9);
    for (const [index, { bounds, frame }] of placed.entries()) {
      const [, x, z] = furniture[index]!;
      assert.ok(bounds);
      assert.ok(Math.abs(frame.position.x - pad.x - x) <= 1e-9);
      assert.ok(Math.abs(frame.position.z - pad.z - z) <= 1e-9);
      assert.ok(Math.abs(bounds.min.y - pad.y) <= 1e-9);
    }
    const drawings = requireFixture(environmentCompiler.environment.display(set));
    assert.deepEqual(drawings.map(({ placement }) => placement).filter((id) => id.startsWith("set/cafe/")).sort(),
      [...ids].sort());
    for (const entry of cafe)
      assert.deepEqual(
        [entry.status, entry.support],
        ["resting", "set/land/ground"],
        entry.node,
      );
    assert.deepEqual(
      requireFixture(environmentCompiler.environment.supportReport(set)).map(({ node }) => node),
      set.placements.map(({ id }) => id),
    );
  });

  test("hangs a mirror placed by a wall relation on that wall, and floats it 0.1 m off by coordinates", (): void => {
    const hung: IAutoMovieCompiledEnvironment = requireFixture(
      create({
        id: "home",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            type: "place", content: level(),
          },
          {
            id: "room",
            type: "place", content: { type: "furnishing",
                room: { type: "size", width: 4, depth: 3.2 },
                pieces: [
                  {
                    id: "mirror",
                    prop: {}, model: mirror,
                    relation: { type: "wall", wall: "+x", along: { align: "start", offset: 1 } },
                  },
                ],
              },
          },
        ],
      }),
    );
    const entry = status(hung, "home/room/mirror");
    assert.ok(
      entry?.status === "wall-borne" &&
        entry.support === "home/room/walls/+x" &&
        Math.abs(entry.gap!) <= 1e-9,
      JSON.stringify(entry),
    );
    const frame = environmentAnchor(hung, "room", "mirror");
    const loose: IAutoMovieCompiledEnvironment = requireFixture(
      create({
        id: "home",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            type: "place", content: level(),
          },
          {
            id: "mirror",
            place: {
              offset: {
                x: frame.position.x - 0.1,
                y: frame.position.y,
                z: frame.position.z,
              },
              turn: frame.rotation,
            },
            type: "place", content: AutoMovieEnvironmentFeature.prop({
              model: mirror,
            }),
          },
        ],
      }),
    );
    assert.equal(status(loose, "home/mirror")?.status, "floating");
  });

  test("leaves no stock interior or outdoor piece floating or sunk", (): void => {
    const interior: IAutoMovieCompiledEnvironment = requireFixture(
      create({
        id: "interior",
        seed: 5,
        entries: [
          {
            id: "floor",
            place: { offset: { x: -10, y: 0, z: -10 } },
            type: "place", content: level(),
          },
          {
            id: "room",
            type: "place", content: { type: "furnishing",
                room: { type: "size", width: 4, depth: 3.2 },
                pieces: [
                  {
                    id: "sofa",
                    prop: {}, model: AutoMovieArchetypePart.use(AutoMovieArchetypeSeat.part({ kind: "sofa", places: 2, mass: 20, seatDepth: 0.55, backHeight: 0.4, armHeight: 0.25 }), { seed: 1022 }),
                    relation: { type: "wall", wall: "-z", along: { align: "start", offset: 0.4 } },
                  },
                  {
                    id: "coffee",
                    prop: {}, model: AutoMovieArchetypePart.use(AutoMovieArchetypeTable.part({ kind: "coffee", mass: 12, height: 0.43 }), { seed: 1016 }),
                    relation: { type: "beside", piece: "sofa", side: "front", gap: 0.45, faces: "toward" },
                  },
                  {
                    id: "mirror",
                    prop: {}, model: mirror,
                    relation: { type: "wall", wall: "+x", along: { align: "start", offset: 1 } },
                  },
                ],
              },
          },
        ],
      }),
    );
    const outdoor: IAutoMovieCompiledEnvironment = requireFixture(
      create({
        id: "outdoor",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -15, y: 0, z: -10 } },
            type: "place", content:
              AutoMovieEnvironmentFeature.terrain({
                width: 30,
                depth: 20,
                tolerance: 0.01,
                relief: { type: "plane" },
                finish: { color: "#85846a" },
                paths: [
                  {
                    id: "trail",
                    points: [
                      { type: "local", x: 2, z: 10 },
                      { type: "local", x: 28, z: 10 },
                    ],
                    width: 2,
                    grade: {
                      margin: 0.5,
                      cut: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                      fill: AutoMovieEnvironmentDefaults.GRADED_SLOPE,
                    },
                  },
                ],
                plantings: [
                  {
                    id: "stand",
                    area: {
                      type: "polygon",
                      vertices: [
                        { x: 4, z: 3 },
                        { x: 26, z: 3 },
                        { x: 26, z: 17 },
                        { x: 4, z: 17 },
                      ],
                    },
                    spacing: 5,
                    species: [
                      AutoMovieEnvironmentFeature.tree({
                        id: "oak",
                        model: AutoMovieArchetypePart.use(AutoMovieArchetypeTree.part({ kind: "whiteOak" })),
                        trunk: { dimension: "dbh" },
                        varied: {
                          stature: { dimension: "height" },
                          heights: { least: 24, most: 30 },
                          trunks: { least: 0.91, most: 1.22 },
                        },
                      }),
                    ],
                    variation: 1,
                  },
                ],
                amenities: [{ id: "rock", at: { x: 3, z: 12 } }, { id: "bench", at: { x: 27, z: 8 } }],
              }),
          },
          {
            id: "rock",
            place: { on: ["land", "amenities", "rock"] },
            type: "place", content: AutoMovieEnvironmentFeature.prop({
              model: AutoMovieArchetypePart.use(AutoMovieArchetypeRock.part({
                kind: "boulder", form: "irregular", outline: "00000000000003ff",
              }), { seed: 1023 }),
            }),
          },
          {
            id: "bench",
            place: { on: ["land", "amenities", "bench"] },
            type: "place", content: AutoMovieEnvironmentFeature.prop({
              model: AutoMovieArchetypePart.use(AutoMovieArchetypeSeat.part({ kind: "bench", places: 2, mass: 9 }), { seed: 1024 }),
            }),
          },
        ],
      }),
    );
    for (const environment of [interior, outdoor])
      for (const entry of requireFixture(environmentCompiler.environment.supportReport(environment)))
        assert.ok(
          entry.status !== "floating" && entry.status !== "sunk",
          `${entry.node}: ${entry.status}`,
        );
    assert.equal(status(interior, "interior/room/mirror")?.status, "wall-borne");
  });
});
