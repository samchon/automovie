import assert from "node:assert/strict";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentContent,
  IAutoMovieModel,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeMirror } from "../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeSeat } from "../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../models/furniture/AutoMovieArchetypeTable";
import { deriveArchetypeSeed } from "../internal/seeded-parameters/deriveArchetypeSeed";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeRock } from "../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";

describe("AutoMovieArchetypeEnvironment support report", (): void => {
  const create = AutoMovieArchetypeEnvironment.create;
  const entrySeed = (id: string, key: string, seed: number = 5): number =>
    deriveArchetypeSeed(seed, `${id}/${key}`);
  const level = (id: string, key: string = "land"): IAutoMovieEnvironmentContent =>
    requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.terrain(
        { size: { width: 20, depth: 20 } },
        entrySeed(id, key),
      ),
    );
  const status = (
    environment: IAutoMovieEnvironment,
    node: string,
  ): IAutoMovieSetPieceSupport | undefined =>
    environment.support.find(
      (entry: IAutoMovieSetPieceSupport): boolean => entry.node === node,
    );
  const mirror: IAutoMovieModel = requireArchetypeFixture(
    AutoMovieArchetypeMirror.create({ kind: "wall" }, 1019),
  );

  test("rests every stock cafe piece on a terrain pad's ground", (): void => {
    const set: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "set",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironment.terrain(
                {
                  size: { width: 40, depth: 20 },
                  pads: {
                    plaza: {
                      outline: [
                        { x: 2, z: 2 },
                        { x: 18, z: 2 },
                        { x: 18, z: 18 },
                        { x: 2, z: 18 },
                      ],
                      height: 0.5,
                    },
                  },
                  amenities: { cafe: { x: 10, z: 10 } },
                },
                entrySeed("set", "land"),
              ),
            ),
          },
          {
            id: "cafe",
            place: { on: "land/amenities/cafe" },
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironmentFurnishing.cafeKit(
                {
                  room: { width: 10, depth: 8 },
                  tables: 2,
                },
                entrySeed("set", "cafe"),
              ),
            ),
          },
        ],
      }),
    );
    const cafe: IAutoMovieSetPieceSupport[] = set.support.filter(({ node }) =>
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
      set.support.map(({ node }) => node),
      set.stage.set.map(({ node }) => node),
    );
  });

  test("hangs a mirror placed by a wall relation on that wall, and floats it 0.1 m off by coordinates", (): void => {
    const hung: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "home",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            content: level("home"),
          },
          {
            id: "room",
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
                room: { width: 4, depth: 3.2 },
                pieces: {
                  mirror: {
                    model: mirror,
                    place: { kind: "wall", wall: "+x", offset: 1 },
                  },
                },
              }),
            ),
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
    const frame = hung.anchors["room/mirror"]!;
    const loose: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "home",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -10, y: 0, z: -10 } },
            content: level("home"),
          },
          {
            id: "mirror",
            place: {
              offset: {
                x: frame.translation.x - 0.1,
                y: frame.translation.y,
                z: frame.translation.z,
              },
              turn: frame.rotation,
            },
            content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: mirror,
            }),
          },
        ],
      }),
    );
    assert.equal(status(loose, "home/mirror")?.status, "floating");
  });

  test("leaves no stock interior or outdoor piece floating or sunk", (): void => {
    const interior: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "interior",
        seed: 5,
        entries: [
          {
            id: "floor",
            place: { offset: { x: -10, y: 0, z: -10 } },
            content: level("interior", "floor"),
          },
          {
            id: "room",
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
                room: { width: 4, depth: 3.2 },
                pieces: {
                  sofa: {
                    model: requireArchetypeFixture(
                      AutoMovieArchetypeSeat.create({ kind: "sofa" }, 1022),
                    ),
                    place: { kind: "wall", wall: "-z", offset: 0.4 },
                  },
                  coffee: {
                    model: requireArchetypeFixture(
                      AutoMovieArchetypeTable.create({ kind: "coffee" }, 1016),
                    ),
                    place: { kind: "facing", target: "sofa", distance: 0.45 },
                  },
                  mirror: {
                    model: mirror,
                    place: { kind: "wall", wall: "+x", offset: 1 },
                  },
                },
              }),
            ),
          },
        ],
      }),
    );
    const outdoor: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "outdoor",
        seed: 5,
        entries: [
          {
            id: "land",
            place: { offset: { x: -15, y: 0, z: -10 } },
            content: requireArchetypeFixture(
              AutoMovieArchetypeEnvironment.terrain(
                {
                  size: { width: 30, depth: 20 },
                  paths: {
                    trail: {
                      points: [
                        { x: 2, z: 10 },
                        { x: 28, z: 10 },
                      ],
                      width: 2,
                    },
                  },
                  woods: {
                    stand: {
                      outline: [
                        { x: 4, z: 3 },
                        { x: 26, z: 3 },
                        { x: 26, z: 17 },
                        { x: 4, z: 17 },
                      ],
                      spacing: 5,
                    },
                  },
                  amenities: { rock: { x: 3, z: 12 }, bench: { x: 27, z: 8 } },
                },
                entrySeed("outdoor", "land"),
              ),
            ),
          },
          {
            id: "rock",
            place: { on: "land/amenities/rock" },
            content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: requireArchetypeFixture(
                AutoMovieArchetypeRock.create({ kind: "boulder" }, 1023),
              ),
            }),
          },
          {
            id: "bench",
            place: { on: "land/amenities/bench" },
            content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: requireArchetypeFixture(
                AutoMovieArchetypeSeat.create({ kind: "bench" }, 1024),
              ),
            }),
          },
        ],
      }),
    );
    for (const environment of [interior, outdoor])
      for (const entry of environment.support)
        assert.ok(
          entry.status !== "floating" && entry.status !== "sunk",
          `${entry.node}: ${entry.status}`,
        );
    assert.equal(status(interior, "interior/room/mirror")?.status, "wall-borne");
  });
});
