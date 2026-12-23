import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionRigidBreak,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindRigid } from "./bindRigid";

function unexpected(): never {
  throw new Error("An unrigged body needs no external products.");
}

const request: IAutoMovieCompilerRequest = {
  get model(): never { return unexpected(); },
  get motion(): never { return unexpected(); },
  get environment(): never { return unexpected(); },
  get staging(): never { return unexpected(); },
  with: unexpected, run: unexpected,
};
const occurrence: IAutoMovieMotionOccurrence = { root: "break", path: ["fall"], iterations: [] };
const plane = { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } };
const fracture: IAutoMovieMotionRigidBreak = {
  source: {
    type: "rigid", planes: [plane], end: 5,
    bodies: [{
      start: 1, shape: { type: "upright" },
      from: { position: { x: 0, y: 9.80665 / 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  },
  time: "landing",
  corners: [-1, 1].flatMap((x) => [0, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z })))),
  sites: [-0.5, 0.5].map((x) => ({ x, y: 0.5, z: 0 })),
  velocities: [{ x: -2, z: 0 }, { x: 1, z: 0 }],
};
const movement: IAutoMovieMotionMovementRigid = {
  type: "rigid", bodies: [], breaks: fracture, planes: [{ ...plane, friction: 1 / 9.80665 }], end: 5,
};

test("a rotating shaft meets the nearer sphere before the face and holds the embedded pose", () => {
  const result = bindRigid(request, occurrence, { type: "rigid", end: 1, bodies: [{
    from: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    start: 0, velocity: { x: 0, y: 0, z: 10 }, shape: { type: "shaft", length: 0.5, embed: 0.1 },
  }], targets: [
    { type: "plane", id: "back", point: { x: 0, y: 0, z: 5 }, normal: { x: 0, y: 0, z: -1 } },
    { type: "sphere", id: "near", center: { x: 0, y: 1, z: 2 }, radius: 0.5 },
  ] }, unexpected).value;
  assert.ok(result.success);
  const body = result.value.bodies[0]!;
  assert.deepEqual(body.instants.map(({ name }) => name), ["impact", "impact:near"]);
  const t: number = body.instants[0]!.time;
  assert.ok(t > 0.1 && t < 0.15);
  assert.ok(nclose(body.pose(1).root.position.z, body.pose(t).root.position.z, 1e-12));
});

test("an elastic return peaks at its initial height without reading the cast", () => {
  const result = bindRigid(request, occurrence, { type: "rigid", end: 3, bodies: [{
    from: { position: { x: 0, y: 9.80665 / 2 + 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    start: 0, velocity: { x: 0, y: 0, z: 2 }, shape: { type: "round", radius: 0.5, gyration: 0.4 },
  }], planes: [{ ...plane, restitution: 1, friction: 0.3 }] }, unexpected).value;
  assert.ok(result.success);
  const body = result.value.bodies[0]!;
  assert.ok(nclose(body.pose(2).root.position.y, 9.80665 / 2 + 0.5, 1e-12));
  assert.ok(nclose(body.pose(1).root.position.y, 0.5, 1e-12));
  assert.ok(nclose(body.pose(2).root.position.z, 4, 1e-12));
});

test("a landing cue splits the last body and preserves the world directions and site order", () => {
  const result = bindRigid(request, occurrence, movement).value;
  assert.ok(result.success);
  const [whole, left, right] = result.value.bodies;
  assert.ok(whole && left && right);
  assert.equal(left.piece?.site, 0);
  assert.equal(right.piece?.site, 1);
  assert.ok(nclose(left.start, 2, 1e-12));
  assert.ok(nclose(whole.pose(left.start).root.position.y, 0, 1e-12));
  assert.ok(nclose(left.pose(10).root.position.x, -2, 1e-12));
  assert.ok(nclose(right.pose(10).root.position.x, 0.5, 1e-12));
  assert.ok(nclose(left.pose(3).root.position.x, -1.5, 1e-12));
  assert.ok(nclose(right.instants.find(({ name }) => name === "rest")!.time, 3, 1e-12));
});

test("fracture layout shares only confirmed holds across seeks and clipped takes", () => {
  const result = bindRigid(request, occurrence, movement).value;
  assert.ok(result.success && result.value.fracture);
  const layout = result.value.fracture.layout("cardboard");
  assert.equal(layout.impact, 2);
  assert.deepEqual(layout.rests, [4, 3]);
  assert.equal(layout.at(1).parts, layout.parts);
  assert.equal(layout.at(1).root.position.y, 9.80665 / 2);
  const final = layout.at(5);
  assert.equal(final.parts, layout.at(4).parts);
  assert.deepEqual(final.parts.map((part) => part.transform?.translation.x), [-2, 0.5]);
  assert.ok(final.parts.every((part) => part.material === "cardboard"));
  const moving = layout.at(3);
  assert.equal(moving.parts[1], final.parts[1]);
  assert.equal(moving.parts[0]?.transform?.translation.x, -1.5);
  assert.notEqual(moving.parts, final.parts);
  assert.throws(() => layout.at(NaN), RangeError);
  const clipped = bindRigid(request, occurrence, { ...movement, end: 3.5 }).value;
  assert.ok(clipped.success && clipped.value.fracture);
  const short = clipped.value.fracture.layout(null);
  assert.deepEqual(short.rests, [null, 3]);
  assert.equal(short.at(5).parts[0]?.transform?.translation.x, -1.875);
});

test("a missing cue or velocity cannot silently release a subset of pieces", () => {
  for (const edits of [{ time: "missing" }, { velocities: [] }]) {
    const result = bindRigid(request, occurrence, { ...movement, breaks: { ...fracture, ...edits } }).value;
    assert.ok(!result.success && result.value === null);
  }
});

test("smooth walls and the bed reflect independently while a spinning ball keeps turning", () => {
  const zero = plane.point;
  const result = bindRigid(request, occurrence, { type: "rigid", end: 5, bodies: [{
    from: { position: { x: 0, y: 9.80665 / 2 + 0.5, z: 0 }, rotation: { ...zero, w: 1 } },
    start: 0, velocity: { ...zero, x: 2 }, spin: { ...zero, y: Math.PI },
    shape: { type: "round", radius: 0.5, gyration: 0.4 },
  }], planes: [
    { point: { ...zero, x: 1.5 }, normal: { ...zero, x: -2 }, friction: 0, restitution: 0.5 },
    { ...plane, friction: 0, restitution: 1 },
    { point: { ...zero, x: -1.5 }, normal: { ...zero, x: 2 }, friction: 0, restitution: 0.5 },
  ] }, unexpected).value;
  assert.ok(result.success);
  const body = result.value.bodies[0]!;
  assert.ok(nclose(body.pose(3).root.position.x, -0.75, 1e-12));
  assert.ok(nclose(body.pose(1).root.position.y, 0.5, 1e-12));
  assert.ok(nclose(body.pose(1).root.rotation.y, 1, 1e-12));
  assert.ok(nclose(body.pose(0.5).root.position.x, 1, 1e-12));
  assert.ok(nclose(body.rate(2.5)!.velocity.x, 0.5, 1e-12));
});
