import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareAxisAngle } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { digestTestContent } from "../test/model/digestTestContent";
import { environmentFrame } from "./environmentFrame";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { layerQuery } from "./layerQuery";

test("keeps a locally level bridge on a tilted layer", () => {
  const finish = { color: "#aaaaaa" };
  for (const angle of [0, 30, 90, 0]) {
    const frame = { position: { x: 1, y: 2, z: 3 }, rotation: prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle) };
    const state = environmentLayout({
      scope: [], models: { next: new Map() },
      source: { type: "environment", id: "yard", frame, entries: [
        ...[0, 2, 4].map((x, i) => ({
          id: String(i), type: "place", place: { offset: { x, y: 0, z: 0 } },
          content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 50, z: 50, width: 1, depth: 1 } },
        } as const)),
        { id: "way", type: "connect", content: {
          type: "passage", from: ["0"], to: ["2"], width: 1, finish, over: [{ at: ["1"] }],
          form: { type: "bridge", thickness: 0.1 },
        } },
      ] },
    }, digestTestContent, (fault) => assert.fail(fault.message));
    const query = layerQuery.prepareGround(state);
    const world = preparePoint(frame);
    assert.deepEqual(state.links[0]!.sections.map(({ kind }) => kind), ["level", "level"]);
    assert.ok(Math.abs(state.links[0]!.length - 4) < 1e-12);
    for (const [i, section] of state.links[0]!.sections.entries()) {
      const expected = world({ x: 2 * (i + 1), y: 0, z: 0 });
      const { x, y, z } = section.points.at(-1)!;
      assert.ok(Math.hypot(x - expected.x, y - expected.y, z - expected.z) < 1e-12);
      const ground = state.collisions.find((shape) => shape.geometry.kind === "ground" &&
        shape.entryId === "yard/way" && shape.geometry.surfaceId === section.surfaceId);
      const mid = world({ x: 2 * i + 1, y: 0, z: 0 });
      const hit = query({ spaceId: "yard/way", position: world({ x: 2 * i + 1, y: 0.5, z: 0 }) });
      assert.ok(hit && hit.surfaceId === section.surfaceId);
      assert.ok(Math.hypot(hit.position.x - mid.x, hit.position.y - mid.y, hit.position.z - mid.z) < 1e-12);
      const solid = state.collisions.find((shape) => shape.entryId === section.surfaceId);
      assert.ok(solid && solid.geometry.kind === "box");
      const top = preparePoint(solid.frame)({ x: 0, y: solid.geometry.halfExtents.y, z: 0 });
      assert.ok(Math.hypot(top.x - mid.x, top.y - mid.y, top.z - mid.z) < 1e-12);
      if (angle === 90) assert.equal(ground, undefined);
      else {
        assert.ok(ground && ground.geometry.kind === "ground");
        assert.deepEqual(ground.frame, environmentFrame());
        const height = prepareGroundRule(ground.geometry.rule).height(mid.x, mid.z);
        assert.ok(Math.abs(height - mid.y) < 1e-12);
      }
    }
  }
});

function passage(turn: number, rise: number, width: number) {
  const finish = { color: "#aaaaaa" };
  const offsets = [{ x: 0, y: 0, z: 0 }, { x: 0, y: rise, z: 6 }, { x: turn * 6, y: 2 * rise, z: 6 }];
  return environmentLayout({
    scope: [], models: { next: new Map() },
    source: { type: "environment", id: "yard", entries: [
      ...offsets.map((offset, i) => ({
        id: String(i), type: "place", place: { offset },
        content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 50, z: 50, width: 1, depth: 1 } },
      } as const)),
      { id: "way", type: "connect", content: {
        type: "passage", from: ["0"], to: ["2"], width, finish,
        over: [{ at: ["1"], width: 2, ...(rise ? { radius: 3 } : {}) }],
        form: rise ? { type: "ramp", thickness: 0.1 } : { type: "bridge", thickness: 0.1 },
      } },
    ] },
  }, digestTestContent, (fault) => assert.fail(fault.message));
}

test("closes a narrowing bridge at a right angle", () => {
  for (const turn of [1, -1]) for (const width of [2, 4]) {
    const { patches } = passage(turn, 0, width);
    for (const side of [1, -1]) {
      const x = turn * side * 0.6;
      const z = 6 - side * 0.5;
      const count = patches.filter((patch) => environmentGround([patch], new Set(["yard/way"]))({
        spaceId: "yard/way", x, z,
      })?.height === 0).length;
      assert.equal(count, 1, JSON.stringify({ x, z, width }));
    }
  }
});

test("matches support to a rising curved ramp", () => {
  for (const turn of [1, -1]) {
    const { patches, links, collisions } = passage(turn, 1, 2);
    const ground = environmentGround(patches, new Set(["yard/way"]));
    const sections = links[0]!.sections;
    assert.equal(sections.length, patches.length);
    for (const [i, { support }] of patches.entries()) {
      const points = sections[i]!.points;
      const solid = collisions.find(({ entryId }) => entryId === support.surfaceId)!;
      assert.equal(solid.geometry.kind, "hull");
      const vertices = solid.geometry.points.map(preparePoint(solid.frame));
      for (const corner of support.boundary) {
        const top = Math.max(...vertices.filter((v) =>
          Math.hypot(v.x - corner.x, v.z - corner.z) < 1e-10).map((v) => v.y));
        assert.ok(Math.abs(top - corner.y) < 1e-10);
      }
      const a = points[0]!;
      const b = points.at(-1)!;
      const height = ground({ spaceId: "yard/way", x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 })!.height;
      assert.ok(Math.abs(height - (a.y + b.y) / 2) < 1e-10);
    }
    assert.ok(patches.some((patch) => patch.support.boundary.length === 3));
  }
});
