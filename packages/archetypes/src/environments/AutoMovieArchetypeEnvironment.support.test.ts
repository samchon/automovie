import assert from "node:assert/strict";
import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentItem,
  IAutoMovieModel,
  IAutoMovieSetPieceSupport,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeMirror } from "../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetypeSeat } from "../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../models/furniture/AutoMovieArchetypeTable";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeRock } from "../models/nature/AutoMovieArchetypeRock";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";

describe("AutoMovieArchetypeEnvironment support report", (): void => {
  const create = AutoMovieArchetypeEnvironment.create;
  const level = (): IAutoMovieEnvironmentItem => ({
    at: { x: -10, y: 0, z: -10 },
    use: AutoMovieArchetypeEnvironment.terrain({
      size: { width: 20, depth: 20 },
    }),
  });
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
        items: {
          land: {
            at: { x: -10, y: 0, z: -10 },
            use: AutoMovieArchetypeEnvironment.terrain({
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
            }),
          },
          cafe: {
            at: { anchor: "land/amenities/cafe" },
            use: AutoMovieArchetypeEnvironmentFurnishing.cafeKit({
              room: { width: 10, depth: 8 },
              tables: 2,
            }),
          },
        },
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
        items: {
          land: level(),
          room: {
            use: AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
              room: { width: 4, depth: 3.2 },
              pieces: {
                mirror: {
                  model: mirror,
                  place: { kind: "wall", wall: "+x", offset: 1 },
                },
              },
            }),
          },
        },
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
        items: {
          land: level(),
          mirror: {
            at: {
              x: frame.translation.x - 0.1,
              y: frame.translation.y,
              z: frame.translation.z,
            },
            rotation: frame.rotation,
            use: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: mirror,
            }),
          },
        },
      }),
    );
    assert.equal(status(loose, "home/mirror")?.status, "floating");
  });

  test("leaves no stock interior or outdoor piece floating or sunk", (): void => {
    const interior: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "interior",
        seed: 5,
        items: {
          floor: level(),
          room: {
            use: AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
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
          },
        },
      }),
    );
    const outdoor: IAutoMovieEnvironment = requireArchetypeFixture(
      create({
        id: "outdoor",
        seed: 5,
        items: {
          land: {
            at: { x: -15, y: 0, z: -10 },
            use: AutoMovieArchetypeEnvironment.terrain({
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
            }),
          },
          rock: {
            at: { anchor: "land/amenities/rock" },
            use: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: requireArchetypeFixture(
                AutoMovieArchetypeRock.create({ kind: "boulder" }, 1023),
              ),
            }),
          },
          bench: {
            at: { anchor: "land/amenities/bench" },
            use: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: requireArchetypeFixture(
                AutoMovieArchetypeSeat.create({ kind: "bench" }, 1024),
              ),
            }),
          },
        },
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
