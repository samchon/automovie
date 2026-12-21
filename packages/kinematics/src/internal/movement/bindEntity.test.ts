import { AutoMovieGeometrySpatialPath } from "@automovie/geometry";
import type { IAutoMovieEntity, IAutoMovieMotionTravelIndexed } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindEntity } from "./bindEntity";
import { prepareEntityClock } from "./prepareEntityClock";

const axis = { x: 0, y: 1, z: 0 };
const rest = {
  translation: { ...axis, y: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
};
const model = { id: "lift", target: "supplied-model", type: "reference" } as const;
const rig: IAutoMovieEntity = {
  id: "lift", profile: null, bodies: [], sites: [], slots: [], effectors: [],
  rig: { id: "lift", bones: [
    { bone: "door", parent: "cabin", rest,
      joint: { type: "prismatic", axis: { ...axis, x: 1, y: 0 }, limit: { type: "range", min: 0, max: 1 } } },
    { bone: "cabin", parent: null, rest,
      joint: { type: "prismatic", axis, limit: { type: "range", min: 0, max: 2 } } },
  ] },
};
const travel: IAutoMovieMotionTravelIndexed = {
  type: "indexed", initial: 0, duration: 1, rate: 1, acceleration: 1, jerk: 1,
  stops: { link: "cabin", values: [0, 2], followers: [{ link: "door", engaged: 1, rest: 0 }] },
  trips: [{ start: 0, to: 1, depart: "leaving", arrive: "arriving", finish: "opened" },
    { start: 7, to: 0 }],
};

test("indexed trips release, travel, engage and hold their link frames in world space", () => {
  const clock = prepareEntityClock({ type: "entity", model, travels: [travel] });
  assert.ok(clock);
  const body = bindEntity(clock, rig);
  assert.ok(body);
  assert.deepEqual(body.instants.map(({ time }) => time), [1, 5, 6]);
  assert.deepEqual(body.pose(-1).travels, { cabin: 0, door: 0 });
  assert.equal(body.pose(3).travels.cabin, 1);
  assert.deepEqual(body.frame("link", "door", 5.5)?.position, { x: 0.5, y: 2, z: 0 });
  assert.deepEqual(body.pose(6.5).travels, { cabin: 2, door: 1 });
  assert.deepEqual(body.pose(7.5).travels, { cabin: 2, door: 0.5 });
  assert.deepEqual(body.pose(16).travels, { cabin: 0, door: 1 });
  assert.equal(body.frame("site", "door", 5), null);
});

test("four wing hinges share one stroke and an interrupted beat holds the tuck", () => {
  const bird: IAutoMovieEntity = { ...rig, rig: { id: "bird", bones: [
    { bone: "body", parent: null, rest, joint: { type: "fixed" } },
    ...["l", "r", "lf", "rf"].map((bone) => ({
      bone, rest, parent: bone.length === 1 ? "body" : bone[0]!,
      joint: { type: "revolute" as const, axis, limit: { min: -40, max: 60, type: "range" as const } },
    })),
  ] } };
  const wings = { type: "wings", mode: "flapBound", frequency: 2, duty: 0.5, amplitude: 80,
    area: 0.064, mass: 0.25, span: 0.647, shoulders: { left: "l", right: "r" },
    folds: { left: { link: "lf", folded: 60 }, right: { link: "rf", folded: 60 } } } as const;
  const source = { type: "entity", model, start: 1, end: 3, travels: [wings] } as const;
  const clock = prepareEntityClock(source);
  assert.ok(clock);
  const body = bindEntity(clock, bird);
  assert.ok(body);
  assert.deepEqual(body.pose(1.25).travels, { l: -40, r: -40, lf: 0, rf: 0 });
  assert.deepEqual(body.pose(1.75).travels, { l: 40, r: 40, lf: 60, rf: 60 });
  assert.deepEqual(body.pose(2.25).travels, body.pose(1.25).travels);
  assert.equal(body.cycles.length, 0);
  const steady = prepareEntityClock({ ...source, travels: [{ ...wings, mode: "flap" }] });
  assert.ok(steady);
  assert.equal(bindEntity(steady, bird)?.cycles[0]?.phase(1.25), 0.5);
  assert.equal(prepareEntityClock({ ...source, travels: [{ ...wings, duty: 0 }] }), null);
  const large = prepareEntityClock({ ...source, travels: [{ ...wings, amplitude: 81 }] });
  assert.ok(large);
  assert.equal(bindEntity(large, bird), null);
});

test("indexed trips cannot overlap, drive a missing stop or conflict with another writer", () => {
  for (const trips of [[{ start: 0, to: 2 }], [{ start: 0, to: 1 }, { start: 4, to: 0 }]])
    assert.equal(prepareEntityClock({ type: "entity", model, travels: [{ ...travel, trips }] }), null);
  assert.equal(prepareEntityClock({ type: "entity", model, travels: [travel,
    { type: "held", link: "door", value: 0 }] }), null);
});

test("route cues keep their own endpoints when a joint moves before departure", () => {
  const clock = prepareEntityClock({
    type: "entity", model,
    course: { type: "trajectory", trajectory: {
      start: { x: 0, z: 0, heading: 0 }, time: 2, cruise: 1, acceleration: 1, deceleration: 1,
      legs: [{ kind: "straight", length: 4 }],
    } },
    travels: [{ type: "track", link: "door", profile: { type: "linear", start: 0, end: 1, from: 0, to: 1 } }],
  });
  assert.ok(clock);
  assert.equal(clock.start, 0);
  assert.deepEqual(clock.instants, [{ name: "depart", time: 2 }, { name: "stop", time: 7 }]);
});

test("a path dwell is constant and endpoint holds use the same pose and root", () => {
  const clock = prepareEntityClock({ type: "entity", course: { type: "path",
    path: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }] },
    run: [{ distance: 0, time: 0 }, { distance: 2, time: 1 }, { distance: 2, time: 2 }, { distance: 4, time: 3 }],
  } });
  assert.ok(clock);
  const body = bindEntity(clock, null);
  assert.ok(body);
  assert.equal(body.pose(1.5).root.position.z, 2);
  assert.deepEqual(body.root!(4), body.pose(3).root);
});

test("cars share a path clock and retain the leading span and gap through a dwell", () => {
  const path = { join: "straight" as const, points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 64 }] };
  const track = AutoMovieGeometrySpatialPath.prepare(path);
  const clock = prepareEntityClock({ type: "entity", course: { type: "path", path, span: 4,
    run: [{ distance: 10, time: 0 }, { distance: 26, time: 2 }, { distance: 26, time: 3 }, { distance: 42, time: 5 }],
  } });
  assert.ok(clock && track);
  const head = bindEntity(clock, null, undefined, { track });
  const tail = bindEntity(clock, null, undefined, { track, offset: 5 });
  assert.ok(head && tail);
  assert.deepEqual(tail.instants, [{ name: "depart", time: 0 }, { name: "arrive", time: 5 }]);
  for (const t of [6, 2.5, 0, 1, 2.5])
    assert.equal(head.pose(t).root.position.z - tail.pose(t).root.position.z, 5);
  assert.equal(tail.pose(2.5).root.position.z, 21);
  assert.equal(bindEntity(clock, null, undefined, { track, offset: 7 }), null);
});

test("a linear door drive holds at the key while a separate drive continues", () => {
  const clock = prepareEntityClock({ type: "entity", model, travels: [
    { type: "track", link: "door", profile: { type: "linear", from: 0, to: 1, start: 1, end: 2 }, finish: "open" },
    { type: "track", link: "door", after: "open", profile: { type: "linear", from: 1, to: 0, start: 1, end: 2 } },
  ] });
  assert.ok(clock);
  const body = bindEntity(clock, rig);
  assert.ok(body);
  assert.deepEqual([1, 1.25, 1.5, 2.5, 3.75, 4].map((t) => body.pose(t).travels.door), [0, 0.25, 0.5, 1, 0.25, 0]);
});
