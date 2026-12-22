import { AutoMovieGeometryKinematicsOperations as K, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieModelProducts, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IBodyMaterial } from "./IBodyMaterial";
import type { IBodyMember } from "./IBodyMember";
import { groupBodies } from "./groupBodies";

/** A body that is one ball of 0.2 m. */
const MATERIAL = { segments: { mass: 1, segments: [{ bone: "hips", mass: 1, centerOfMass: { x: 0, y: 0, z: 0 }, shapes: [{
  kind: "sphere", id: "ball", material: "flesh", radius: 0.2,
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } }] }],
} as unknown as IAutoMovieModelProducts.IHumanSegments } as IBodyMaterial;
const INTERVAL = { start: 0, end: 4 };

type Holder = Parameters<typeof groupBodies>[0][number];

/** @param at The place of the body along x at a second. */
function holder(id: string, at: (second: number) => number, rest: Partial<Holder> = {}): Holder {
  return { id, events: [], material: () => MATERIAL, terms: () => null,
    supports: { terms: [], pins: [], unbalanced: [], loads: [] },
    read: ({ filmSecond }) => ({ id, root: { position: { x: at(filmSecond), y: 0, z: 0 }, rotation: Q.identity() },
      bones: K.indexResolvedBones([{ bone: "hips", worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: Q.identity(),
        localRotation: Q.identity() }]) }) as unknown as Reader.ISubject,
    ...rest };
}

describe("groupBodies", () => {
  it("leaves apart who has nothing to do with another", () => {
    assert.deepEqual(groupBodies([holder("a", () => 0), holder("b", () => 3)], INTERVAL, []), [["a"], ["b"]]);
  });

  it("joins those that meet at one time between two events, and no one else", () => {
    // The balls touch at 0.4 m, so only from 1.95 to 2.05 s.
    const passing = (second: number): number => 0.3 + 2 * Math.abs(second - 2);
    assert.deepEqual(groupBodies([holder("a", () => 0), holder("b", passing), holder("c", () => -2)], INTERVAL, []),
      [["a", "b"], ["c"]]);
  });

  it("joins a bearer with its load, both ends of a tie, and a hand with who carries its hold", () => {
    const loads = [{ performer: "b", mass: 40, start: 1, end: 2 }];
    const terms: IBodyMember["terms"] = (limb, { filmSecond }) => limb === "leftArm" && filmSecond > 1 && filmSecond < 2
      ? { free: [], span: null, on: { performer: "c", bone: "rightHand" } } : null;
    const end = (performer: string) => ({ performer, bone: "chest" as const, local: { x: 0, y: 0, z: 0 } });
    const groups = groupBodies([
      holder("a", () => 0, { supports: { terms: [], pins: [], unbalanced: [], loads } }), holder("b", () => 5),
      holder("c", () => 10), holder("d", () => 15, { terms, events: [1, 2] }), holder("e", () => 20), holder("f", () => 25),
    ], INTERVAL, [{ prop: "sash", from: end("e"), to: end("f"), length: 6, start: 0, end: 4 }]);
    assert.deepEqual(groups.map((group) => [...group].sort()).sort(), [["a", "b"], ["c", "d"], ["e", "f"]]);
  });
});
