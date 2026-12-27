import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigCoupling } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelSource } from "./IModelSource";
import { coupledJoints } from "./coupledJoints";

const place = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const [key, bolt] = [{ of: "key" }, { of: "bolt" }];

/** The coordinates of two slides, of which one is held at 0, with their ranges. */
function coordinates(held: string, ...couplings: readonly IAutoMovieRigCoupling[]): readonly (readonly [string, object | null])[] {
  const source: Pick<IModelSource, "entity" | "joints" | "statedRig"> = {
    statedRig: { couplings },
    joints: ["key", "bolt"].map((id) => ({ id, kind: "slider", parent: null, rest: place, parts: [], axes: [
      { channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: [0, id === held ? 0 : 1] },
    ] })),
    entity: null,
  };
  return AutoMovieGeometryRigReadingOperations.modelTree(source, coupledJoints(source)).joints.flatMap(({ id, motion }) =>
    motion.type === "axes" ? motion.axes.map(({ range }) => [id, range] as const) : []);
}

test("a joint that is held at 0 still binds the one that it is coupled with", (): void => {
  const tied: readonly IAutoMovieRigCoupling[] = [
    { type: "sum", id: "tie", range: { least: 0, most: 0 }, terms: [{ coordinate: bolt, factor: 1 }, { coordinate: key, factor: 0.4 }] },
    { type: "table", id: "tie", leader: key, follower: bolt, rows: [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }] },
  ];
  for (const held of ["key", "bolt"])
    for (const coupling of tied) {
      // Every coordinate that a coupling names is one of the rig, and the held one stands at 0.
      const read = coordinates(held, coupling);
      assert.deepEqual(read.map(([id]) => id), ["key", "bolt"]);
      assert.deepEqual(new Map(read).get(held), { least: 0, most: 0 });
    }
  // Without a coupling it is no coordinate.
  assert.deepEqual(coordinates("key").map(([id]) => id), ["bolt"]);
});
