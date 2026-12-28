import { FURNITURE_INPUTS } from "../executable/cases/internal/FURNITURE_INPUTS";
import { ROOM_INPUTS } from "../executable/cases/internal/ROOM_INPUTS";
import { MIRROR_INPUTS } from "../executable/cases/internal/MIRROR_INPUTS";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import assert from "node:assert/strict";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";
import { afterAll, describe, test } from "vitest";

afterAll(() => environmentCompiler.close());

import { AutoMovieArchetypeMirror } from "../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeSeat } from "../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeRock } from "../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeTree } from "../models/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";

describe("AutoMovieArchetypeEnvironment support report", (): void => {
  const create = compileEnvironment;
  const level = (): IAutoMovieEnvironmentContent =>

      AutoMovieArchetypeEnvironment.terrain({
        width: 20, depth: 20, tolerance: 0.01, relief: { type: "plane" }, finish: { color: "#85846a" },
      });
  const status = (
    environment: IAutoMovieCompiledEnvironment,
    node: string,
  ): IAutoMovieSetPieceSupport | undefined =>
    requireArchetypeFixture(environmentCompiler.environment.supportReport(environment)).find(
      (entry: IAutoMovieSetPieceSupport): boolean => entry.node === node,
    );
  const mirror = AutoMovieArchetypeMirror.create(MIRROR_INPUTS.wall, 1019);

  test("rests every stock cafe piece on a terrain pad's ground", (): void => {
    const set: IAutoMovieCompiledEnvironment = requireArchetypeFixture(
      create({
        id: "set",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            type: "place", content:
              AutoMovieArchetypeEnvironment.terrain({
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
                      cut: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                      fill: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                    },
                  },
                ],
                amenities: [{ id: "cafe", at: { x: 10, z: 10 } }],
              }),
          },
          {
            id: "cafe",
            place: { on: ["land", "amenities", "cafe"] },
            type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.cafeKit(undefined,
                { ...ROOM_INPUTS.cafe,
                  room: { type: "size", width: 10, depth: 8 },
                  aisle: 0.915,
                  tables: 2,
                },
                5,
              ),
          },
        ],
      }),
    );
    const cafe: IAutoMovieSetPieceSupport[] = requireArchetypeFixture(environmentCompiler.environment.supportReport(set)).filter(({ node }) =>
      node.startsWith("set/cafe/"),
    );
    // One counter and two tables with two chairs each.
    assert.equal(cafe.length, 7);
    for (const entry of cafe)
      assert.deepEqual(
        [entry.status, entry.support],
        ["resting", "set/land/ground"],
        entry.node,
      );
    assert.deepEqual(
      requireArchetypeFixture(environmentCompiler.environment.supportReport(set)).map(({ node }) => node),
      set.placements.map(({ id }) => id),
    );
  });

  test("hangs a mirror placed by a wall relation on that wall, and floats it 0.1 m off by coordinates", (): void => {
    const hung: IAutoMovieCompiledEnvironment = requireArchetypeFixture(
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
            type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
                room: { type: "size", width: 4, depth: 3.2 },
                pieces: [
                  {
                    id: "mirror",
                    model: mirror,
                    relation: { type: "wall", wall: "+x", along: { align: "start", offset: 1 } },
                  },
                ],
              }),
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
    const loose: IAutoMovieCompiledEnvironment = requireArchetypeFixture(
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
            type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: mirror,
            }),
          },
        ],
      }),
    );
    assert.equal(status(loose, "home/mirror")?.status, "floating");
  });

  test("leaves no stock interior or outdoor piece floating or sunk", (): void => {
    const interior: IAutoMovieCompiledEnvironment = requireArchetypeFixture(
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
            type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
                room: { type: "size", width: 4, depth: 3.2 },
                pieces: [
                  {
                    id: "sofa",
                    model: AutoMovieArchetypeSeat.create({ kind: "sofa", ...FURNITURE_INPUTS.seat.sofa }, 1022),
                    relation: { type: "wall", wall: "-z", along: { align: "start", offset: 0.4 } },
                  },
                  {
                    id: "coffee",
                    model: AutoMovieArchetypeTable.create({ kind: "coffee", mass: 12, height: 0.43 }, 1016),
                    relation: { type: "beside", piece: "sofa", side: "front", gap: 0.45, faces: "toward" },
                  },
                  {
                    id: "mirror",
                    model: mirror,
                    relation: { type: "wall", wall: "+x", along: { align: "start", offset: 1 } },
                  },
                ],
              }),
          },
        ],
      }),
    );
    const outdoor: IAutoMovieCompiledEnvironment = requireArchetypeFixture(
      create({
        id: "outdoor",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -15, y: 0, z: -10 } },
            type: "place", content:
              AutoMovieArchetypeEnvironment.terrain({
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
                      cut: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
                      fill: AutoMovieArchetypeEnvironment.GRADED_SLOPE,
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
                      AutoMovieArchetypeEnvironment.tree({
                        id: "oak",
                        model: AutoMovieArchetypeTree.create({ kind: "whiteOak", id: "oak" }),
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
            type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: AutoMovieArchetypeRock.create({
                kind: "boulder", form: "irregular", outline: "00000000000003ff",
              }, 1023),
            }),
          },
          {
            id: "bench",
            place: { on: ["land", "amenities", "bench"] },
            type: "place", content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: AutoMovieArchetypeSeat.create({ kind: "bench", ...FURNITURE_INPUTS.seat.bench }, 1024),
            }),
          },
        ],
      }),
    );
    for (const environment of [interior, outdoor])
      for (const entry of requireArchetypeFixture(environmentCompiler.environment.supportReport(environment)))
        assert.ok(
          entry.status !== "floating" && entry.status !== "sunk",
          `${entry.node}: ${entry.status}`,
        );
    assert.equal(status(interior, "interior/room/mirror")?.status, "wall-borne");
  });
});
