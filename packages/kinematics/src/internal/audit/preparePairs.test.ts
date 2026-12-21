import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePairs } from "./preparePairs";

function frame(x: number) {
  return { position: { x, y: 0, z: 0 }, rotation: Q.identity() };
}

test("sibling thighs and nonadjacent limbs retain contact while each joint is indexed once", () => {
  const names = ["hips", "leftUpperLeg", "rightUpperLeg", "spine", "chest", "leftUpperArm"];
  const segments = names.map((bone) => ({ bone, shapes: [{
    id: bone, transform: frame(0), material: "test", kind: "sphere" as const, radius: 0.5,
  }] }));
  let reads = 0;
  const joints = ["hips", "hips", "hips", "spine", "chest"].map((bone, i) => ({
    get parent() { ++reads; return bone; }, child: names[i + 1]!,
  }));
  const pairs = preparePairs({ segments, joints }, null);
  const poses = new Map(names.map((bone, i) => [bone, frame(2 * i)]));
  poses.set("hips", frame(2));
  assert.deepEqual(pairs(poses), { depth: 0, where: "" });
  poses.set("hips", frame(0));
  poses.set("rightUpperLeg", frame(2.25));
  assert.deepEqual(pairs(poses), { depth: 0.75, where: "leftUpperLeg/rightUpperLeg" });
  poses.set("leftUpperArm", frame(6));
  assert.deepEqual(pairs(poses), { depth: 1, where: "spine/leftUpperArm" });
  assert.equal(reads, joints.length);
  const selected = preparePairs({ segments, joints, collisionExclusions: [
    { a: "leftUpperArm", b: "spine", reason: "test only" },
  ] }, null, new Set(["leftUpperArm"]));
  poses.delete("spine");
  poses.delete("chest");
  assert.deepEqual(selected(poses), { depth: 0, where: "" });
  poses.set("leftUpperArm", frame(2));
  assert.deepEqual(selected(poses), { depth: 1, where: "leftUpperLeg/leftUpperArm" });
});

test("separated shapes read each placement once and build no distance readers until contact", () => {
  let radii = 0;
  const segments = Array.from({ length: 32 }, (_, i) => ({
    bone: String(i), shapes: [{ id: String(i), transform: frame(0), material: "test", kind: "sphere" as const,
      get radius() { ++radii; return 0.5; } }],
  }));
  const pairs = preparePairs({ segments, joints: [] }, null);
  let reads = 0;
  class Poses extends Map<string, ReturnType<typeof frame>> {
    override get(key: string) { ++reads; return super.get(key); }
  }
  const poses = new Poses(segments.map(({ bone }, i) => [bone, frame(2 * i)]));
  radii = 0;
  assert.deepEqual(pairs(poses), { depth: 0, where: "" });
  assert.equal(reads, 32);
  assert.equal(radii, 0);
  poses.set("1", frame(0.75));
  assert.deepEqual(pairs(poses), { depth: 0.25, where: "0/1" });
  assert.ok(radii > 0);
  radii = 0;
  poses.set("1", frame(0.25));
  assert.deepEqual(pairs(poses), { depth: 0.75, where: "0/1" });
  assert.equal(radii, 0);
  poses.delete("31");
  assert.equal(pairs(poses), null);
  poses.set("31", frame(NaN));
  assert.equal(pairs(poses), null);
});

test("a crossing retains each overlapping distance once even when a deeper pair came first", () => {
  const names = ["hips", "leftHand", "rightHand", "leftFoot"];
  const segments = names.map((bone) => ({ bone, shapes: [{
    id: bone, transform: frame(0), material: "test", kind: "sphere" as const, radius: 0.5,
  }] }));
  const pairs = preparePairs({ segments, joints: [] }, null);
  const poses = new Map([["hips", frame(0)], ["leftHand", frame(0.125)],
    ["rightHand", frame(1.0625)], ["leftFoot", frame(4)]]);
  const readers = new Map<number, unknown>();
  for (let i = 0; i < 32; ++i) {
    const hits: [string, string, number][] = [];
    const deepest = pairs(poses, poses, (key, a, b, depth, distance) => {
      if (!i) readers.set(key, distance);
      else assert.equal(distance, readers.get(key));
      hits.push([a, b, depth]);
    });
    assert.deepEqual(deepest, { depth: 0.875, where: "hips/leftHand" });
    assert.deepEqual(hits, [["hips", "leftHand", 0.875], ["leftHand", "rightHand", 0.0625]]);
  }
  assert.equal(readers.size, 2);
});

test("two copies of one body use separate placements and test even the same bone", () => {
  const body = { joints: [], segments: [{ bone: "hips", shapes: [{
    id: "pelvis", transform: frame(1), material: "test", kind: "sphere" as const, radius: 0.5,
  }] }] };
  const pairs = preparePairs(body, body);
  const actor = (x: number) => new Map([["hips", frame(x)]]);
  assert.deepEqual(pairs(actor(0), actor(1)), { depth: 0, where: "" });
  assert.deepEqual(pairs(actor(0), actor(0.75)), { depth: 0.25, where: "hips/hips" });
});

test("the sweep preserves segment order for equally deep contacts across changing poses", () => {
  function sphere(x: number) {
    return { id: String(x), transform: frame(x), material: "test", kind: "sphere" as const, radius: 0.5 };
  }
  const pairs = preparePairs({ joints: [], segments: [
    { bone: "hips", shapes: [sphere(0), sphere(4)] },
    { bone: "spine", shapes: [sphere(0)] },
    { bone: "chest", shapes: [sphere(0)] },
  ] }, null);
  const poses = new Map([["hips", frame(0)], ["spine", frame(4)], ["chest", frame(0)]]);
  assert.deepEqual(pairs(poses), { depth: 1, where: "hips/spine" });
  poses.set("spine", frame(6));
  assert.deepEqual(pairs(poses), { depth: 1, where: "hips/chest" });
  poses.set("spine", frame(4));
  assert.deepEqual(pairs(poses), { depth: 1, where: "hips/spine" });
});
