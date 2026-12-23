import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { judgeMotionFeaturePromise } from "./judgeMotionFeaturePromise";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";

type Measure = Motion.IFrameComparison["measure"];

/** A compiler whose comparisons answer by the measure alone. */
function comparing(values: Partial<Record<Measure, number>>): Motion {
  return {
    audit: {
      compareFrames: (_film: Reader, request: Motion.IFrameComparison) => {
        const value = values[request.measure];
        return value === undefined
          ? { success: false, errors: [{ path: "$.measure", reason: `unexpected ${request.measure}` }] }
          : { success: true, value: { value } };
      },
    },
  } as unknown as Motion;
}

/** Two seconds of "a", whose one action publishes `stroke` at half a second and lets a ball go there. */
const FILM = {
  interval: { start: 0, end: 2 },
  interactions: [{ id: "throw", kind: "release", actor: "a", object: "ball", filmSecond: 0.5 }],
  actions: [{
    performer: "a", action: "swing", overlay: null, interval: { start: 0, end: 2 },
    events: [{ name: "stroke", filmSecond: 0.5 }],
  }],
} as unknown as Reader;

/** Only the shoulders and the forearm are read. */
const NARROW = { shoulderHalfWidth: 0.15, forearm: 0.25 } as IAutoMovieBodyMeasure;
const BROAD = { shoulderHalfWidth: 0.2, forearm: 0.25 } as IAutoMovieBodyMeasure;

const LEFT: IMotionFeaturePoint = { type: "joint", bone: "leftFoot" };
const RIGHT: IMotionFeaturePoint = { type: "joint", bone: "rightFoot" };
const during = { type: "at", instants: ["stroke"] } as const;

function judge(
  promise: Exclude<IMotionFeaturePromise, IMotionFeaturePromise.IRefuse>,
  values: Partial<Record<Measure, number>>,
  body?: IAutoMovieBodyMeasure,
) {
  return judgeMotionFeaturePromise(comparing(values), FILM, promise, ["a"], body && (() => body));
}

test("a climber keeps three limbs on the ladder, whichever they are", () => {
  const ladder = { kind: "prop", subject: "ladder" };
  const row = (part: string, start: number, end: number, support: object = ladder) => ({ performer: "a", part, kind: "grip", start, end, support });
  const climbing = (contacts: readonly object[]) => judgeMotionFeaturePromise(comparing({}), { ...FILM, contacts } as unknown as Reader, {
    type: "bears", parts: ["leftHand", "rightHand", "leftFoot", "rightFoot"], least: 3, on: ["ladder"],
    during: { type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" } },
  }, ["a"]).passed;
  const held = [row("leftFoot", 0, 2), row("rightFoot", 0, 2)];
  assert.equal(climbing([...held, row("leftHand", 0, 1), row("rightHand", 0.9, 2)]), true);
  assert.equal(climbing([...held, row("leftHand", 0, 1), row("rightHand", 1.2, 2)]), false);
  // Two windows of one hand are one limb, and the ground is not the ladder.
  assert.equal(climbing([row("leftFoot", 0, 2), row("leftHand", 0, 2), row("leftHand", 0, 2)]), false);
  assert.equal(climbing([...held, row("leftHand", 0, 2, { kind: "ground" })]), false);
});

test("a ball passes its mark at the nearest instant of an interval", () => {
  const passes = {
    type: "meet", a: { type: "root", subject: "ball" }, b: { type: "world", point: { x: 0, y: 1, z: 6 } }, once: true, within: 0.01,
    during: { type: "between", from: "stroke", to: { type: "film", bound: "end" } },
  } as const;
  const nearest = (value: number) => ({
    audit: {
      compareFrames: (_film: Reader, { extremum }: Motion.IFrameComparison) =>
        ({ success: true, value: { value: extremum === "minimum" ? value : 6, filmSecond: 1 } }),
    },
  } as unknown as Motion);
  const passed = (promise: Exclude<IMotionFeaturePromise, IMotionFeaturePromise.IRefuse>, value: number) =>
    judgeMotionFeaturePromise(nearest(value), FILM, promise, ["a"]).passed;
  assert.equal(passed(passes, 0.004), true);
  assert.equal(passed(passes, 0.02), false);
  // Without `once` it would have to stay there, and an instant has no nearest one.
  assert.equal(passed({ ...passes, once: undefined } as unknown as typeof passes, 0.004), false);
  assert.equal(passed({ ...passes, during } as unknown as typeof passes, 0.004), false);
});

test("a range of body lengths asks more metres of a broader body", () => {
  const wide = {
    type: "apart", a: LEFT, b: RIGHT, per: { measures: ["shoulderHalfWidth"] }, minimum: 2, maximum: 2.2, during,
  } as const;
  assert.equal(judge(wide, { distance: 0.31, projection: 0 }, NARROW).passed, true);
  assert.equal(judge(wide, { distance: 0.31, projection: 0 }, BROAD).passed, false);
  assert.equal(judge(wide, { distance: 0.42, projection: 0 }, BROAD).passed, true);
  // Several lengths are summed: 0.2 m and 0.25 m.
  const reach = { ...wide, per: { measures: ["shoulderHalfWidth", "forearm"] }, minimum: 1, maximum: 1 } as const;
  assert.equal(judge(reach, { distance: 0.2 + 0.25, projection: 0 }, BROAD).passed, true);
});

test("a range of body lengths fails without a body or without a length", () => {
  const wide = { type: "apart", a: LEFT, b: RIGHT, minimum: 0, during } as const;
  assert.equal(judge({ ...wide, per: { measures: ["shoulderHalfWidth"] } }, { distance: 1 }).passed, false);
  assert.equal(judge({ ...wide, per: { measures: [] } }, { distance: 1 }, BROAD).passed, false);
});

test("a way is read as an angle off its direction, and only with one", () => {
  // Both projections are the same, so the point goes nowhere along the line and one metre across it.
  const way = {
    type: "travel", point: LEFT, from: { type: "film", bound: "start" }, to: "stroke", as: "angle", minimum: 85, maximum: 95,
  } as const;
  assert.equal(judge({ ...way, along: { x: 0, y: 1, z: 0 } }, { projection: 0.5, distance: 1 }).passed, true);
  assert.equal(judge({ ...way, along: { x: 0, y: 1, z: 0 }, minimum: 50, maximum: 70 }, { projection: 0.5, distance: 1 }).passed, false);
  assert.equal(judge(way, { projection: 0.5, distance: 1 }).passed, false);
  assert.equal(judge({ ...way, along: { x: 0, y: 1, z: 0 } }, { projection: 0.5, distance: 0 }).passed, false);
});

test("a launch asks for the hand's own speed and for a way that ends on the target", () => {
  const launch = {
    type: "launch", prop: "ball", from: "stroke", target: { type: "world", point: { x: 0, y: 1, z: 4 } },
    to: { type: "after", of: "stroke", seconds: 0.5 }, within: 0.01,
  } as const;
  const thrown = (speed: number, miss: number, promise: IMotionFeaturePromise.ILaunch = launch) => {
    const compared = comparing({ projection: 0 });
    const motion = {
      audit: { ...compared.audit, release: () => ({ success: true, value: { speed: 10, elevation: 20, incoming: { speed, miss } } }) },
    } as unknown as Motion;
    return judgeMotionFeaturePromise(motion, FILM, promise, ["a"]).passed;
  };
  assert.equal(thrown(9.5, 0.005), true);
  assert.equal(thrown(8, 0.005), false);
  assert.equal(thrown(9.5, 0.02), false);
  assert.equal(thrown(9.5, 0.005, { ...launch, prop: "cup" }), false);
  assert.equal(thrown(9.5, 0.005, { ...launch, from: { type: "film", bound: "start" } }), false);
});

test("a surface faces a direction within its angle, and a joint faces nothing", () => {
  const palm = {
    type: "faces", point: { type: "socket", socket: "gripLeft" }, toward: { x: 0, y: 0, z: 1 }, maximum: 45, during,
  } as const;
  assert.equal(judge(palm, { tilt: 30 }).passed, true);
  assert.equal(judge(palm, { tilt: 60 }).passed, false);
  assert.equal(judge({ ...palm, point: LEFT }, { tilt: 30 }).passed, false);
});

test("an instant after an event lies on the film's clock and never past its end", () => {
  const stroke = { type: "event", subject: "a", event: "stroke" } as const;
  assert.equal(readMotionFeatureInstant(FILM, { type: "after", of: stroke, seconds: 0.25 }), 0.75);
  assert.equal(typeof readMotionFeatureInstant(FILM, { type: "after", of: stroke, seconds: 1.6 }), "string");
  assert.equal(typeof readMotionFeatureInstant(FILM, { type: "after", of: { ...stroke, event: "lost" }, seconds: 0 }), "string");
});
