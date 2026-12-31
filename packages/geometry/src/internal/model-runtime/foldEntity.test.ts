import type { IAutoMovieSuppliedEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { foldEntity } from "./foldEntity";

test("foldEntity visits reversed chains linearly and keeps the original sweep order", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const counts = [16, 32].map((n) => {
    let reads = 0;
    const joints = Array.from({ length: n }, (_, i): IAutoMovieSuppliedEntity.IJoint => ({
      get parent() { ++reads; return String(n - i - 1); },
      child: String(n - i), frame,
      motion: { type: "axes", axes: [{
        id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0,
      }] },
    }));
    const source = { id: "line", root: { id: "0", frame }, joints, bodies: [], sites: [] };
    const result = foldEntity(source, () => assert.fail());
    assert.deepEqual(result.joints.map((j) => j.id), Array.from({ length: n }, (_, i) => String(i + 1)));
    return reads;
  });
  assert.ok(counts[0]! <= 3 * 16 && counts[1]! <= 3 * 32, JSON.stringify(counts));
});

test("foldEntity retains welded descendants in each moving joint and orders conflicting parents", () => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const edge = (parent: string, child: string, fixed = false): IAutoMovieSuppliedEntity.IJoint =>
    ({ parent, child, frame, motion: { type: "axes", axes: fixed ? [] : [
      { id: "swivel", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 },
    ] } });
  const faults: string[] = [];
  const got = foldEntity({
    id: "door", root: { id: "base", frame }, sites: [],
    joints: [
      edge("door", "handle", true), edge("base", "door"), edge("base", "other"),
      edge("other", "pin"), edge("door", "pin"), edge("absent", "unreachable"),
    ],
    bodies: ["door", "handle"].map((link) => ({ link, parts: [link], shapes: [], body: null })),
  }, (path) => faults.push(path.join(".")));
  assert.deepEqual(faults, ["joints.4.child", "joints.5.parent"]);
  assert.deepEqual(got.joints.map((j) => [j.id, j.parent, j.parts]), [
    ["door", null, ["door", "handle"]], ["other", null, []], ["pin", "other", []],
  ]);
});

test("foldEntity indexes body parts by link once instead of filtering bodies per joint", (): void => {
  const count: number = 60;
  let linkReads: number = 0;
  const identityFrame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const entity: IAutoMovieSuppliedEntity = {
    id: "chain",
    root: { id: "root", frame: identityFrame },
    joints: Array.from({ length: count }, (_, i) => ({
      parent: i === 0 ? "root" : `link_${i - 1}`,
      child: `link_${i}`,
      frame: identityFrame,
      motion: {
        type: "axes" as const,
        axes: [{
          id: "turn",
          motion: "turn" as const,
          direction: { x: 0, y: 1, z: 0 },
          range: { least: -45, most: 45 },
          rest: 0,
        }],
      },
    })),
    bodies: Array.from({ length: count }, (_, i) => {
      const target: string = `link_${i}`;
      return {
        get link(): string {
          ++linkReads;
          return target;
        },
        parts: [`part_${i}`],
        shapes: [],
        body: null,
      };
    }),
    sites: [],
  };
  const errors: string[] = [];
  const folded = foldEntity(entity, (_seg, reason) => errors.push(reason));
  assert.deepEqual(errors, []);
  assert.equal(folded.joints.length, count);
  for (let i: number = 0; i < count; ++i)
    assert.deepEqual(folded.joints[i]!.parts, [`part_${i}`]);
  // Old entity.bodies.filter per joint read body.link 60*60 + 60 = 3,660 times;
  // pre-indexing bodies by link reads body.link <= 180 times.
  assert.ok(linkReads <= 180, `expected <= 180 body.link reads, got ${linkReads}`);
});
