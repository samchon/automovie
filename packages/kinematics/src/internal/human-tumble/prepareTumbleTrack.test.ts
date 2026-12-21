import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareBarRig } from "../performance/prepareBarRig";
import { prepareTumbleClock } from "./prepareTumbleClock";
import { prepareTumbleTrack } from "./prepareTumbleTrack";
import { rollEnvelope } from "./rollEnvelope";

const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const part = { type: "tumble", props: { leave: "start", start: "tuck", end: "land", risen: "end",
  axis: "transverse", turns: 1, posture: { trunk: { pitch: 0 } } } } as const;
const action: IHumanAction = {
  row: { action: "roll", performer: "a", program: "floor", occurrence: { root: "roll", path: [], iterations: [] },
    role: null, overlay: null, entry: 0, interval: { start: 0, end: 5 }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, events: [], decisive: null,
    instants: ["start", "tuck", "over", "land", "end"].map((name, i) => ({ name, filmSecond: i > 2 ? i + 1 : i })) },
  parts: [part],
};

test("the capsule advances by two straights and two half caps, including internal tangency", () => {
  const { spans, distance } = rollEnvelope([
    { part: "head", cosine: -1, sine: 0, radius: 0.5 },
    { part: "seat", cosine: 0, sine: 0, radius: 0.5 },
    { part: "chest", cosine: -1, sine: 0.25, radius: 0.25 },
  ]);
  assert.ok(nclose(distance, 2 + Math.PI, 1e-14));
  assert.deepEqual(spans.map((s) => s.point.part), ["seat", "head", "seat"]);
});

test("a measured sphere rolls both ways without repeating FK, through an asymmetric crown", () => {
  const body = prepareBarRig({
    actor: "a", sites: [],
    skeleton: { id: "body", bones: [
      { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
      { bone: "leftFoot", parent: "hips", constraint: null, rest: Transform.identity() },
      { bone: "rightFoot", parent: "hips", constraint: null, rest: Transform.identity() },
    ] },
    geometry: { joints: [], segments: [{ bone: "hips", shapes: [{
      id: "round", kind: "sphere", transform: { ...frame, position: { x: 0, y: 0.5, z: 0 } },
      radius: 0.5, material: "",
    }] }] },
  });
  for (const turns of [-1, 1]) {
    let solves = 0;
    const rig = { ...body, resolve: (pose: Parameters<NonNullable<typeof body.resolve>>[0]) => {
      ++solves;
      return body.resolve!(pose);
    } };
    const placed = prepareTumbleClock({ ...part, props: { ...part.props, turns } }, frame, rig);
    assert.ok(placed.success);
    assert.ok(nclose(placed.value.exit.position.z, turns * Math.PI, 1e-14));
    const track = prepareTumbleTrack(placed.value, action, part, rig, frame, []);
    assert.ok(track.success);
    const { at } = track.value;
    assert.equal(at(2, false).root.position.y, 1);
    assert.deepEqual(at(5, false).root, placed.value.exit);
    for (let i = 0; i <= 360; ++i) {
      const pose = at(1 + i / 120, false);
      const { rotation, position } = pose.root;
      assert.ok(nclose(position.y + 0.5 - rotation.x ** 2, 0.5, 1e-14));
      assert.ok(nclose(pose.velocity!.z, position.y * pose.angularVelocity.x, 1e-14));
    }
    assert.equal(solves, 2);
  }
  for (const turns of [0, NaN, 0.5]) assert.equal(
    prepareTumbleClock({ ...part, props: { ...part.props, turns } }, frame, body).success, false);
  assert.equal(prepareTumbleClock(part, frame, { ...body, geometry: undefined }).success, false);
});
