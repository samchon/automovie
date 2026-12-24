import type {
  IAutoMovieModelRepeat,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { ICoursePath } from "./ICoursePath";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { coursePath } from "./coursePath";

const PLAIN: IModelInput = {
  id: "thing", family: "thing", name: "thing", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [], connections: [], joints: [], sites: [], materials: [], images: [], fragments: [], lines: [],
  physics: null,
};

const tables = (record: IModelRecord): readonly IAutoMovieRigCouplingTable[] =>
  (record.statedRig?.couplings ?? []).filter((one) => one.type === "table");

describe("modelJoints", (): void => {
  test("the links of a closed chain go round without end, each from its own place", (): void => {
    const corners = [[0, 0, 0], [1, 0, 90], [1, 1, 180], [0, 1, 270]] as const;
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "link", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      joints: [{ id: "wheel", kind: "crank", at: { part: null }, carries: [] }],
      repeats: [{
        parts: ["link"],
        course: { type: "places", places: corners.map(([x, y, z]) => ({ part: null, offset: { x, y }, turn: { z } })) },
        travels: { id: "chain", by: { of: "wheel" }, step: 90, closed: true },
      }],
    });
    assert.equal(record.joints.length, 1 + 4 * 3);
    assert.equal(record.links["link-2"], "chain2-turn");
    const turns = tables(record).filter(({ id }) => id.includes("-turn"));
    for (const { rows, repeats } of turns) {
      assert.equal(repeats, true);
      assert.deepEqual([rows[0], rows.at(-1)!.leader], [{ leader: 0, follower: 0 }, 360]);
      // One round of the course is one whole turn of each link.
      assert.ok(Math.abs(rows.at(-1)!.follower - 360) < 1e-9);
    }
    for (const { rows } of tables(record).filter(({ id }) => !id.includes("-turn")))
      assert.ok(Math.abs(rows.at(-1)!.follower) < 1e-9);
  });

  test("copies on an open course stop at its ends and rest at their own places", (): void => {
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "leaf", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["leaf"], count: 2,
        course: { type: "places", places: [0, 1, 2, 4].map((y) => ({ part: null, offset: { y } })) },
        travels: { id: "door", by: { of: "lift" }, step: 0.5 },
      }],
    });
    assert.deepEqual(record.joints.map(({ id, axes }) => [id, axes[0]!.range]), [["door0-y", [0, 4]], ["door1-y", [-1, 3]]]);
    assert.deepEqual(tables(record)[1]!.rows, [
      { leader: -0.5, follower: -1 }, { leader: 0.5, follower: 1 }, { leader: 1, follower: 3 },
    ]);
  });

  test("copies on a path keep their distance along it, round without end or up to its end", (): void => {
    const make = (
      closed: boolean, turns: boolean,
    ): IModelRecord => assembleTestModel({
      ...PLAIN,
      parts: [{ id: "step", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["step"], spacing: 0.5,
        course: {
          type: "path", turns,
          pieces: [{ length: 1 }, { radius: 0.5, turn: 180 }, ...(closed ? [{ length: 1 }, { radius: 0.5, turn: 180 }] : [])],
          ...(closed && { closed: true }),
        },
        travels: { id: "run", by: { of: "motor" }, step: 90 },
      }],
    });
    const round: number = 2 + Math.PI;
    const chain: IModelRecord = make(true, true);
    const turned = tables(chain).filter(({ id }) => id.includes("-turn"));
    assert.equal(turned.length, Math.ceil(round / 0.5));
    for (const { rows, repeats } of turned) {
      assert.equal(repeats, true);
      assert.deepEqual(rows[0], { leader: 0, follower: 0 });
      assert.ok(Math.abs(rows.at(-1)!.leader - round * 180) < 1e-6 && Math.abs(rows.at(-1)!.follower - 360) < 1e-6);
    }
    // The first copy goes a metre straight ahead before it turns.
    const ahead = tables(chain).find(({ id }) => id.includes("run0-z"))!;
    assert.ok(ahead.rows.some(({ leader, follower }) => Math.abs(leader - 180) < 1e-6 && Math.abs(follower - 1) < 1e-9));
    // Steps that keep their direction slide and never turn.
    assert.ok(make(true, false).joints.every(({ id }) => !id.includes("-turn")));
    // An open path of 1 m and half a circle holds one copy at each half metre.
    const door: IModelRecord = make(false, true);
    assert.equal(tables(door).filter(({ id }) => id.includes("-turn")).length, Math.floor((1 + Math.PI / 2) / 0.5) + 1);
    const third = tables(door).find(({ id }) => id.includes("run2-turn"))!;
    assert.equal(third.repeats, undefined);
    assert.ok(Math.abs(third.rows.at(-1)!.follower - 180) < 1e-6);
  });

  test("equal steps fill a whole path, and one step of the coordinate is one of them", (): void => {
    const lap: number = 2 + Math.PI;
    const make = (given: Partial<IAutoMovieModelRepeat>): IModelRecord => assembleTestModel({
      ...PLAIN,
      parts: [{ id: "step", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } }],
      repeats: [{
        parts: ["step"],
        course: { type: "oval", lap, radius: 0.5 },
        travels: { id: "run", by: { of: "motor" }, step: 1 },
        ...given,
      }],
    });
    for (const [given, count] of [
      [{ spacing: { most: 0.5 } }, Math.ceil(lap / 0.5)],
      [{ spacing: { least: 0.5 } }, Math.floor(lap / 0.5)],
      [{ count: 7 }, 7],
    ] as const) {
      const turns = tables(make(given)).filter(({ id }) => id.includes("-turn"));
      assert.equal(turns.length, count);
      // Once round takes as many steps as there are copies.
      for (const { rows } of turns) assert.ok(Math.abs(rows.at(-1)!.leader - count) < 1e-9);
    }
  });

  test("a stiff link lies on a path with both of its ends", (): void => {
    const [radius, link] = [0.25, 0.4];
    const path: ICoursePath = coursePath({
      type: "path", closed: true, link,
      pieces: [{ length: 1 }, { radius, turn: 180 }, { length: 1 }, { radius, turn: 180 }],
    });
    for (const way of [0.1, 0.9, 1.3, path.length - 0.05]) {
      const { translation, rotation } = path.at(way);
      for (const side of [-1, 1]) {
        const end = rotateVector(rotation, { x: 0, y: 0, z: 1 });
        const bare = coursePath({
          type: "path", closed: true,
          pieces: [{ length: 1 }, { radius, turn: 180 }, { length: 1 }, { radius, turn: 180 }],
        }).at((way + side * link / 2 + path.length) % path.length).translation;
        const [dx, dz] = [bare.x - translation.x, bare.z - translation.z];
        // Each end of the path's chord lies on the line of the link, to its own side.
        assert.ok(Math.abs(dx * end.z - dz * end.x) < 1e-9);
        assert.ok(side * (dx * end.x + dz * end.z) > 0);
      }
    }
    // In the middle of a turn the chord lies nearer to its centre by the sagitta.
    const { translation } = path.at(1 + Math.PI * radius / 2);
    assert.ok(Math.abs(translation.z - 1 - radius * Math.cos(link / 2 / radius)) < 1e-9);
  });

  test("a formed part has one target for each other shape, and its site goes along", (): void => {
    const box = (height: number) => ({ type: "box", width: 1, height, depth: 1 }) as const;
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "cushion", shape: box(2) }],
      sites: [{ id: "top", kind: "surface", at: { part: "cushion", align: { y: "max" } } }],
      formings: [{
        id: "sink", part: "cushion", by: { of: "press" },
        rows: [{ at: 0 }, { at: 1, shape: box(1), sites: [{ site: "top", at: { part: null, offset: { y: 0.5 } } }] }],
      }],
    });
    const { geometry } = record.model.parts[0]!;
    assert.ok(geometry.type === "mesh");
    const [target] = geometry.mesh.targets!;
    assert.equal(target!.name, "sink#1");
    for (const [i, y] of Array.from(geometry.mesh.positions).entries())
      assert.ok(Math.abs(target!.positions[i]! - (i % 3 === 1 ? -y / 2 : 0)) < 1e-12);
    assert.deepEqual(record.statedRig!.channels!.map(({ id }) => id), ["sink#1"]);
    assert.equal(record.model.affordances.find(({ id }) => id === "top")!.rides, "sink-top-y");
    assert.deepEqual(record.joints[0]!.axes[0]!.range, [-0.5, 0]);
  });
});
