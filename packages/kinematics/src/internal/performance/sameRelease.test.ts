import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IInterceptBinding } from "../human-intercept/IInterceptBinding";
import type { IClockFacts } from "./IClockFacts";
import { sameRelease } from "./sameRelease";

const EVENT = { id: "throw", actionIndex: 0, actor: "a", filmSecond: 2 } as unknown as Reader.IInteraction;
const LAUNCH: Launch = { prop: "ball", time: 1, point: { x: 0, y: 1.8, z: 0 }, velocity: { x: 0, y: 3, z: 8 },
  rotation: Q.identity(), sphere: { radius: 0.1, centre: { x: 0, y: 0, z: 0 } } };
/** The ball crosses the receiver 4 m away half a second after its release. */
const meeting = (after: unknown): Pick<IInterceptBinding, "part" | "clock"> =>
  ({ part: { props: { after } }, clock: { caught: 2.5 } }) as unknown as Pick<IInterceptBinding, "part" | "clock">;
const CROSSING = meeting({ point: { x: 0, y: 1.5, z: 4 } });
const same = (launch: Partial<Launch>, intercept = CROSSING, event: Partial<Reader.IInteraction> = {}): boolean =>
  sameRelease({ event: EVENT, launch: LAUNCH } as unknown as NonNullable<IClockFacts["releases"]>[number],
    { ...EVENT, ...event }, { ...LAUNCH, ...launch }, intercept);

describe("sameRelease", () => {
  it("accepts a release that brings the ball to the placed meeting within the width of a site", () => {
    assert.ok(same({}));
    // The hand lets go 4 mm further on, and the ball is 4 mm past the place at the meeting.
    assert.ok(same({ point: { x: 0, y: 1.8, z: 0.004 } }));
    assert.ok(!same({ point: { x: 0, y: 1.8, z: 0.006 } }));
    // A faster ball is 25 mm past the place after half a second.
    assert.ok(!same({ velocity: { x: 0, y: 3, z: 8.05 } }));
  });

  it("accepts a turned ball as far as film allows at a site", () => {
    const turned = (degrees: number): Partial<Launch> => ({ rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(degrees) });
    assert.ok(same(turned(4.9)));
    assert.ok(!same(turned(5.1)));
  });

  it("refuses a ball that never crosses the place", () => {
    assert.ok(!same({ velocity: { x: 0, y: 3, z: -8 } }));
  });

  it("counts a stated delay from the release, whatever its speed", () => {
    for (const after of [0.5, undefined]) assert.ok(same({ velocity: { x: 0, y: 3, z: 8.5 } }, meeting(after)));
  });

  it("refuses another event, prop, time or ball", () => {
    assert.ok(!same({}, CROSSING, { filmSecond: 2.001 }) && !same({}, CROSSING, { id: "pass" }));
    assert.ok(!same({ prop: "disc" }) && !same({ time: 1.001 }));
    assert.ok(!same({ sphere: { radius: 0.11, centre: { x: 0, y: 0, z: 0 } } }) && !same({ sphere: undefined }));
  });
});
