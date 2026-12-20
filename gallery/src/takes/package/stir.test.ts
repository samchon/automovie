import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { SceneTake } from "../../scenes/SceneTake";
import { SCENES_LABOUR } from "../../scenes/data/SCENES_LABOUR";
import { readPerformance } from "./readPerformance";

/** Read the kitchen's original acquisition and first stir before frame packing. */
function kitchen(index: number = 0) {
  const scene = SCENES_LABOUR.find(({ id }) => id === "kitchen-and-yard")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[index]!);
  const kat = cast.performers.find(({ subject }) => subject === "kat")!;
  const built = PlaygroundPerformance.prepare({
    ...cast,
    performers: [{ ...kat, actions: kat.actions.slice(0, 2) }],
  }, undefined, undefined, true);
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  const { performance, models } = built.value;
  const pose = readPerformance.pose(performance, "kat");
  const tip = readPerformance.site(performance, "spoon", "face");
  const grip = readPerformance.site(performance, "spoon", "grip");
  const spoon = readPerformance.prop(performance, "spoon");
  const handle = models.get("spoon")!.affordances!.find(({ id }) => id === "grip")!;
  const radius = handle.aperture! / 2;
  const length = handle.frame.translation.y + handle.length! / 2;
  const [pickup, stir] = readPerformance.actions(performance, "kat", false);
  assert.ok(pickup && stir);
  assert.equal(stir.entry, pickup.interval.end);
  const event = (name: string) => readPerformance.eventTime(stir, name);
  const floor = readPerformance.prop(performance, "pan", "inside")(stir.entry).position;
  const rim = readPerformance.prop(performance, "pan", "rim")(stir.entry).position;
  const width = models.get("pan")!.affordances!.find(({ id }) => id === "inside")!.width!;
  function read(t: number) {
    const polygon = readPerformance.subject(performance, "kat", t).polygon;
    assert.ok(polygon, `polygon placements at ${t} s`);
    const hand = polygon.find(({ bone }) => bone === "rightHand")!;
    // Undo the display's X/Z reflection and invert the hand rotation.
    const { position: p, rotation: q } = hand;
    const socket = grip(t);
    const face = tip(t);
    assert.ok(socket.success && face.success);
    const local = AutoMovieGeometryQuaternion.rotateVector(
      { x: q.z, y: q.y, z: q.x, w: q.w },
      AutoMovieGeometryVector3.subtract(socket.value.position, { x: p.z, y: p.y, z: p.x }),
    );
    // The handle runs from the spoon origin along local +Y. Every part of
    // its cylinder touching the rim plane has an axis point within one
    // handle radius of the plane. Clip the finite axis to this slab.
    const frame = spoon(t);
    const axis = AutoMovieGeometryQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
    const height = rim.y - frame.position.y;
    let gap = Infinity;
    if (Math.min(0, length * axis.y) <= height + radius &&
        Math.max(0, length * axis.y) >= height - radius) {
      // Distance from the pan axis is convex along a segment.
      for (const end of [height - radius, height + radius]) {
        const d = axis.y === 0
          ? (end < height ? 0 : length)
          : Math.max(0, Math.min(length, end / axis.y));
        const at = AutoMovieGeometryVector3.addScaled(frame.position, axis, d);
        gap = Math.min(gap, width / 2 - radius - Math.hypot(at.x - floor.x, at.z - floor.z));
      }
    }
    return { local, point: face.value.position, gap };
  }
  return {
    read, floor, rim, width,
    deviation: (t: number) => pose(t).joints.find(({ bone }) => bone === "rightHand")!.abduction ?? 0,
    from: stir.entry, to: stir.interval.end, ready: event("ready"), recover: event("recover"),
  };
}

test("the cook approaches the pan within the wrist deviation acceleration limit", () => {
  const { deviation, from, ready } = kitchen(2);
  // A centred second difference averages acceleration with a triangular
  // kernel. It cannot exceed the continuous limit (Perry 2006, Table 2.1).
  const steps = 256;
  const dt = (ready - from) / steps;
  const values = Array.from({ length: steps + 1 }, (_, i) => deviation(from + i * dt));
  for (let i = 1; i < steps; ++i) {
    const acceleration = Math.abs(values[i - 1]! - 2 * values[i]! + values[i + 1]!) / (dt * dt);
    assert.ok(acceleration <= 2790.1, `wrist deviation ${acceleration} deg/s² at ${from + i * dt} s`);
  }
});

test("the cook carries the acquired spoon through the opening and around the pan", () => {
  const { read, floor, rim, width, from, to, ready, recover } = kitchen();
  const cold = kitchen();
  const socket = read(from).local;
  const times = [from, ready, recover, to];
  // Check the joins exactly and the open intervals at subframe instants.
  for (let i = 1; i < 4; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    for (let j = 1; j < 128; ++j) times.push(a + (b - a) * j / 128);
  }
  times.sort((a, b) => a - b);
  const path = times.map(read);
  const tolerance = 0.001; // The arm planner's one millimetre material contact bound.
  const directions = new Set<string>();
  let crossed = false;
  for (let i = times.length - 1; i >= 0; --i) {
    const t = times[i]!;
    const { point, local, gap } = path[i]!;
    assert.deepEqual(cold.read(t), path[i]);
    assert.ok(gap > 0, `spoon shaft at the rim at ${t} s, margin ${gap} m`);
    if (Number.isFinite(gap)) crossed = true;
    assert.ok(AutoMovieGeometryVector3.distance(socket, local) <= tolerance);
    const x = point.x - floor.x;
    const z = point.z - floor.z;
    const radius = Math.hypot(x, z);
    if (point.y <= rim.y) {
      assert.ok(point.y > floor.y);
      assert.ok(radius < width / 2);
    }
    if (ready <= t && t <= recover) {
      assert.ok(Math.abs(radius - width / 4) <= tolerance);
      assert.ok(Math.abs(point.y - (rim.y + floor.y) / 2) <= tolerance);
      directions.add(`${x >= 0},${z >= 0}`);
    }
  }
  assert.ok(crossed);
  assert.equal(directions.size, 4);
});
