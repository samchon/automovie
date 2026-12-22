import { nclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IClockFacts } from "../performance/IClockFacts";
import type { IInterceptBinding } from "./IInterceptBinding";
import { playedMeeting } from "./playedMeeting";

type Binding = Pick<IInterceptBinding, "part" | "clock" | "start">;

const EVENT = { id: "throw", actionIndex: 0, actor: "a", filmSecond: 2 } as unknown as Reader.IInteraction;
const LAUNCH: Launch = { prop: "ball", time: 1, point: { x: 0, y: 1.8, z: 0 }, velocity: { x: 0, y: 3, z: 8 },
  rotation: Q.identity(), sphere: { radius: 0.1, centre: { x: 0, y: 0, z: 0 } } };
/** The ball crosses the receiver 4 m away half a second after its release. */
const receiver = (after: unknown): Binding => ({ start: 2.25, part: { props: { after } },
  clock: { approach: 0.25, caught: 2.5, secured: 2.75 } }) as unknown as Binding;
const CROSSING = receiver({ point: { x: 0, y: 1.5, z: 4 } });
const meet = (launch: Partial<Launch>, intercept = CROSSING, event: Partial<Reader.IInteraction> = {}): number | null =>
  playedMeeting({ event: EVENT, launch: LAUNCH } as unknown as NonNullable<IClockFacts["releases"]>[number],
    { ...EVENT, ...event }, { ...LAUNCH, ...launch }, intercept);

describe("playedMeeting", () => {
  it("keeps the time of a launch that has not changed", () => {
    assert.equal(meet({}), 2.5);
  });

  it("puts the centre on the plane for another place, speed or height of the launch", () => {
    for (const launch of [
      { point: { x: 0, y: 1.8, z: 0.006 } }, { velocity: { x: 0, y: 3, z: 10 } },
      // A steep lob falls at more than twice the speed at which it crosses.
      { point: { x: 0, y: 1.8, z: 0.5 }, velocity: { x: 0, y: Gravity.STANDARD / 2 - 16, z: 7 } },
    ]) {
      const { point, velocity } = { ...LAUNCH, ...launch };
      const caught = meet(launch);
      assert.ok(caught !== null);
      assert.ok(nclose(point.z + velocity.z * (caught - EVENT.filmSecond), 4, 1e-12));
    }
  });

  it("refuses a crossing that leaves no approach or no give, or that never comes", () => {
    for (const z of [16, 5, -8]) assert.equal(meet({ velocity: { x: 0, y: 3, z } }), null);
  });

  it("counts a stated delay from the release, whatever its speed", () => {
    for (const after of [0.5, undefined]) assert.equal(meet({ velocity: { x: 0, y: 3, z: 8.5 } }, receiver(after)), 2.5);
  });

  it("meets the centre of a turned ball where it then is", () => {
    const sphere = { radius: 0.1, centre: { x: 0, y: 0, z: 0.25 } };
    const original = { ...LAUNCH, sphere };
    const known = { event: EVENT, launch: original } as unknown as NonNullable<IClockFacts["releases"]>[number];
    for (const degrees of [0, 4, 90, 180]) {
      const rotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);
      const caught = playedMeeting(known, EVENT, { ...original, rotation }, CROSSING);
      // The centre lies a quarter of a metre off the origin, along the turned +Z.
      const ahead: number = 0.25 * Math.cos(degrees * Q.DEG2RAD);
      assert.ok(caught !== null && nclose(caught, 2 + (4 - ahead) / 8, 1e-12));
    }
  });

  it("refuses another event, prop, time or ball", () => {
    for (const other of [
      meet({}, CROSSING, { filmSecond: 2.001 }), meet({}, CROSSING, { id: "pass" }), meet({ prop: "disc" }), meet({ time: 1.001 }),
      meet({ sphere: { radius: 0.11, centre: { x: 0, y: 0, z: 0 } } }), meet({ sphere: undefined }),
    ]) assert.equal(other, null);
  });
});
