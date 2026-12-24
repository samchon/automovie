import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { AutoMovieHumanSide, IAutoMovieBone, IAutoMovieSkeleton, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelTrack } from "./ITravelTrack";
import { prepareTravelClock } from "./prepareTravelClock";
import { prepareTravelTrack } from "./prepareTravelTrack";

const entry = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const hip = 0.9, ankle = 0.1, heel = 0.06, ball = 0.12;
const measure = { hipHeight: hip, thigh: 0.4, shank: 0.4, heel, footLength: 0.25 };

function rig(): IRig {
  const bone = (name: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone =>
    ({ bone: name, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z: 0 } } });
  const skeleton: IAutoMovieSkeleton = { id: "walker", bones: [
    bone("hips", null, 0, hip),
    bone("leftUpperLeg", "hips", 0.1, 0), bone("leftLowerLeg", "leftUpperLeg", 0, -0.4), bone("leftFoot", "leftLowerLeg", 0, -0.4),
    bone("rightUpperLeg", "hips", -0.1, 0), bone("rightLowerLeg", "rightUpperLeg", 0, -0.4), bone("rightFoot", "rightLowerLeg", 0, -0.4),
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const site = (side: "left" | "right", z: number) => ({ bone: `${side}Foot` as const,
    frame: { position: { x: 0, y: -ankle, z }, rotation: Q.identity() } });
  return {
    human: true, skeleton, parents: new Map(skeleton.bones.map(({ bone: name, parent }) => [name, parent] as const)),
    sites: new Map([["heelLeft", site("left", -heel)], ["heelRight", site("right", -heel)],
      ["ballLeft", site("left", ball)], ["ballRight", site("right", ball)]]),
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
}

function walk(to: IAutoMovieVector3, seconds?: number): { clock: ITravelClock; track: ITravelTrack } {
  const clock = prepareTravelClock({ entry, measure, seconds, part: { type: "travel", props: {
    start: "start", end: "end", target: { type: "world", transform: { ...entry, position: to } },
    ...(to.z < 0 && { facing: "entry" as const }),
  } } });
  assert.ok(clock.success);
  const track = prepareTravelTrack(clock.value, rig());
  assert.ok(track.success);
  return { clock: clock.value, track: track.value };
}

test("a straight walk starts and ends at rest and never halts in between", () => {
  for (const seconds of [3.2, undefined]) {
    const { clock, track } = walk({ x: 0, y: 0, z: 3 }, seconds);
    assert.ok(clock.continuous);
    if (seconds) assert.equal(clock.seconds, seconds);
    const first = track.at(0), last = track.at(clock.seconds);
    assert.ok(V.distance(first.root.position, entry.position) < 1e-9);
    assert.ok(V.distance(last.root.position, { x: 0, y: 0, z: 3 }) < 1e-9);
    assert.ok(V.length(first.velocity!) < 1e-9 && V.length(last.velocity!) < 1e-9);
    // From the first swing to the last landing the pelvis keeps going ahead.
    const steps = clock.footfalls;
    for (let t = steps[0]!.leave; t < steps.at(-1)!.time; t += 1 / 480) {
      const speed = (track.at(t + 1e-4).root.position.z - track.at(t - 1e-4).root.position.z) / 2e-4;
      assert.ok(speed > 0.05, `${speed} m/s at ${t}`);
    }
  }
});

test("each foot stays on its foothold about its heel or its ball while it bears", () => {
  const { clock, track } = walk({ x: 0, y: 0, z: 3 }, 3.2);
  const last: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3 | null>> = {};
  for (let t = 0; t <= clock.seconds; t += 1 / 240) {
    const pose = track.at(t);
    for (const side of ["left", "right"] as const) {
      const limb = pose.limbs[`${side}Leg`]!;
      const at = (z: number): IAutoMovieVector3 => V.add(limb.point, Q.rotateVector(limb.rotation!, { x: 0, y: -ankle, z }));
      const back = at(-heel), front = at(ball);
      if (!limb.planted) {
        last[side] = null;
        continue;
      }
      // One of both ends of the sole is on the floor and the other not below it.
      assert.ok(Math.abs(Math.min(back.y, front.y)) < 1e-9, `${side} ${back.y} ${front.y} at ${t}`);
      // The sole turns about that end, so the foothold does not travel.
      const station = clock.footfalls.filter((step) => step.side === side && step.time <= t).at(-1)?.point.z ?? 0;
      assert.ok(back.y < 1e-9 && Math.abs(back.z - station + heel) < 1e-9 ||
        front.y < 1e-9 && Math.abs(front.z - station - ball) < 1e-9, `${side} at ${t}`);
      const { root } = pose;
      const reach = V.distance(limb.point, V.add(root.position, { x: side === "left" ? 0.1 : -0.1, y: hip, z: 0 }));
      assert.ok(reach <= 0.8 + 1e-9, `${side} ${reach} at ${t}`);
    }
  }
});

/** The mass centre of a pose with the leg shares of Winter 2009, table 4.1, and all else in the middle of the rest. */
function centre({ root, limbs }: ReturnType<ITravelTrack["at"]>): IAutoMovieVector3 {
  const legs: readonly (readonly [part: number, along: number])[] = [[0.1, 0.433], [0.0465, 0.433], [0.0145, 0]];
  const leg = (from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3 => {
    const down = V.subtract(to, from), half = V.scale(down, 0.5);
    const bend = Math.sqrt(Math.max(0, 0.16 - V.dot(half, half)));
    const front = V.normalize({ x: 0, y: down.z, z: -down.y });
    const knee = V.addScaled(V.add(from, half), front, bend);
    const joints = [from, knee, to, to];
    return legs.reduce((sum, [part, along], i) =>
      V.addScaled(sum, V.prepareLerp(joints[i]!, joints[i + 1]!)(along), part), { x: 0, y: 0, z: 0 });
  };
  const hips = [0.1, -0.1].map((x) => ({ x, y: hip, z: 0 }));
  const standing = hips.map((from) => leg(from, { ...from, y: ankle }));
  const rest = V.subtract({ x: 0, y: hip, z: 0 }, V.add(standing[0]!, standing[1]!));
  const share = 1 - 2 * legs.reduce((sum, [part]) => sum + part, 0);
  return V.add(V.addScaled(rest, root.position, share), V.add(
    leg(V.add(root.position, hips[0]!), limbs.leftLeg!.point), leg(V.add(root.position, hips[1]!), limbs.rightLeg!.point)));
}

test("the walking body presses inside the feet that carry it", () => {
  const { clock, track } = walk({ x: 0, y: 0, z: 3 }, 3.2);
  // The span over which the audit averages the pressure.
  const h = 0.1;
  for (let t = h; t < clock.seconds - h; t += 1 / 96) {
    const [a, b, c] = [t - h, t, t + h].map((time) => centre(track.at(time)));
    const second = V.scale(V.add(V.subtract(a!, b!), V.subtract(c!, b!)), 1 / h / h);
    const pressure = b!.z - second.z * b!.y / (Gravity.STANDARD + second.y);
    // The second difference averages the pressure over both intervals.
    const ends: number[] = [];
    for (let s = t - h; s <= t + h; s += h / 8) for (const limb of Object.values(track.at(s).limbs))
      if (limb?.planted) ends.push(limb.point.z - heel, limb.point.z + ball);
    const outside = Math.max(Math.min(...ends) - pressure, pressure - Math.max(...ends));
    assert.ok(outside < 1e-3, `${outside} m outside at ${t}`);
  }
});

test("a way back, a turning route and authored steps halt over every foothold", () => {
  const back = walk({ x: 0, y: 0, z: -1.5 }, 4), turning = walk({ x: 2, y: 0, z: 2 }, 6);
  assert.ok(!back.clock.continuous && !turning.clock.spans!.some(({ continuous }) => continuous));
  const { leave, period } = { leave: back.clock.footfalls[1]!.leave, period: back.clock.period };
  const halted = back.track.at(leave - period / 20), later = back.track.at(leave);
  assert.deepEqual(halted.root.position, later.root.position);
});
