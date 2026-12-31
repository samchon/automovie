import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieStagedCurve,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionMeasuring } from "../../services/AutoMovieKinematicsMotionMeasuring";
import { askBoom } from "../test/askBoom";
import { drawChain } from "../test/drawChain";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";

const { atan2, degrees, radians, sin } = AutoMovieGeometryMath;
const WORLD: IAutoMovieFrameReference = { type: "world" };
const X = { x: 1, y: 0, z: 0 } as const;
const Y = { x: 0, y: 1, z: 0 } as const;
const Z = { x: 0, y: 0, z: 1 } as const;

function trace(bodies: readonly playStated.IBody[], end: number, measure: IAutoMovieStagingMeasure, tolerance: number): ReturnType<typeof AutoMovieKinematicsMotionMeasuring.trace> {
  const { staging, schedule, motion } = playStated({ end, bodies, statements: [] });
  return AutoMovieKinematicsMotionMeasuring.trace({
    staging, schedule, motion, interval: { start: 0, end }, measure: 0, tolerance,
    statement: askBoom(staging, { type: "within", measure, within: { most: 0 }, tolerance: 0.1 }),
  });
}

/** The greatest difference to a closed form at 4,096 seconds, none of which the trace chooses. */
function missOf(curve: IAutoMovieStagedCurve, end: number, wanted: (second: number) => number): number {
  const value: Float64Array = new Float64Array(1);
  let miss: number = 0;
  for (let index: number = 0; index < 4096; ++index) {
    const second: number = ((index + 0.5) * end) / 4096;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value);
    miss = Math.max(miss, Math.abs(value[0]! - wanted(second)));
  }
  return miss;
}

describe("A trace between the seconds that it reads", (): void => {
  // The four numbers (0, 0, t, 1) turn a root about +Z by twice the angle whose tangent is t.
  const turning: playStated.ICurve = [0, 0, [0, 1], 1];
  const turned = (second: number): number => 2 * atan2(second, 1);
  const arm: playStated.IBody = {
    id: "arm", rig: drawChain("arm", [{ length: 1, direction: Z }]),
    place: [[0, 0.5], 0, 0], attitude: turning, values: { "joint-1": [0, 40, 30] },
  };
  const bent = (second: number): number => radians(40 * second + 30 * second * second);
  const tip: IAutoMovieFrameReference = { type: "body", body: "arm", frame: "tip" };

  const wheel = drawWheel({ kind: "sphere", radius: 0.1 });
  const eccentric = {
    ...wheel,
    links: wheel.links.map((link) => ({
      ...link, solids: link.solids.map((solid) => {
        assert.ok(solid.kind === "sphere");
        return { ...solid, transform: { ...solid.transform, position: { x: 0.01, y: 0, z: 0 } } };
      }),
    })),
  };

  test.each([
    {
      name: "the speed of a body reversing along its path",
      bodies: [{ id: "cart", rig: wheel, place: [[0, -0.004, 0.004], 0, 0] }], end: 1, tolerance: 0.001,
      measure: { type: "rate", of: {
        type: "travel", frame: { type: "body", body: "cart" }, in: WORLD, since: { type: "instant", id: "start" },
      } },
      wanted: (second: number) => Math.abs(0.008 * second - 0.004),
    },
    {
      name: "a rotating sphere centre beside a sphere spinning in place",
      bodies: [
        { id: "turn", rig: eccentric, values: { hub: [0, 180] } },
        { id: "spin", rig: wheel, place: [0, 1, 0], values: { hub: [0, 720] } },
      ], end: 1, tolerance: 0.001,
      measure: { type: "clearance", a: { bodies: ["turn"] }, b: { bodies: ["spin"] } },
      wanted: (second: number) => Math.sqrt(1.0001 - 0.02 * sin(Math.PI * second)) - 0.2,
    },
    {
      name: "the nearer of two translating solid gaps as the nearest pair changes",
      bodies: [
        { id: "centre", rig: drawWheel({ kind: "sphere", radius: 0.1 }), place: [0, 0, 0] },
        { id: "left", rig: drawWheel({ kind: "sphere", radius: 0.1 }), place: [[-1, -0.004], 0, 0] },
        { id: "right", rig: drawWheel({ kind: "sphere", radius: 0.1 }), place: [[1.004, -0.004], 0, 0] },
      ], end: 1, tolerance: 0.001,
      measure: { type: "clearance", a: { bodies: ["centre"] }, b: { bodies: ["left", "right"] } },
      wanted: (second: number) => 0.8 + 0.004 * Math.min(second, 1 - second),
    },
    {
      name: "the distance of a body that passes at 0.3 m",
      bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.1 }), place: [[-2, 4], 0, 0.3] }], end: 1, tolerance: 0.001,
      measure: { type: "distance", from: WORLD, to: { type: "body", body: "cart" } },
      wanted: (second: number) => Math.sqrt((4 * second - 2) ** 2 + 0.09),
    },
    {
      name: "the place of a tip on a joint of a turning and sliding root",
      bodies: [arm], end: 1, tolerance: 0.001,
      measure: { type: "distance", from: WORLD, to: tip, along: X },
      wanted: (second: number) => 0.5 * second - sin(turned(second) + bent(second)),
    },
    {
      name: "the place of the same tip as its own root sees it",
      bodies: [arm], end: 1, tolerance: 0.001,
      measure: { type: "distance", from: { type: "body", body: "arm" }, to: tip, along: X },
      wanted: (second: number) => -sin(bent(second)),
    },
    {
      name: "the angle in space of a turning root",
      bodies: [arm], end: 0.5, tolerance: 0.01,
      measure: { type: "angle", a: WORLD, axisA: X, b: { type: "body", body: "arm" }, axisB: Y },
      wanted: (second: number) => 90 + degrees(turned(second)),
    },
    {
      // At rest the +Z of the tread points along the -X of the world.
      name: "the angle of a wheel past half a turn",
      bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.1 }), values: { hub: [150, 60, 90] } }], end: 1, tolerance: 0.01,
      measure: {
        type: "angle", a: WORLD, axisA: X, b: { type: "body", body: "cart", frame: "tread" }, axisB: { x: 0, y: 0, z: -1 }, about: Z,
      },
      wanted: (second: number) => 150 + 60 * second + 90 * second * second,
    },
  ] satisfies readonly ICase[])("$name stays within the tolerance everywhere and leaves nothing open", ({ bodies, end, tolerance, measure, wanted }: ICase): void => {
    const answer = trace(bodies, end, measure, tolerance);
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings ?? [], []);
    const miss: number = missOf(answer.value.values, end, wanted);
    assert.ok(miss <= tolerance, `${miss}`);
  });

  test("two frames that go together are not halved without end, and the open time is told once", (): void => {
    const place: playStated.ICurve = [[0, 1], 0, 0];
    const rig = drawWheel({ kind: "sphere", radius: 0.1 });
    const answer = trace(
      [{ id: "one", rig, place }, { id: "other", rig, place }], 1,
      { type: "distance", from: { type: "body", body: "one" }, to: { type: "body", body: "other" } }, 0.001,
    );
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind, segments, severity }) => [kind, segments, severity]), [["undecided", ["measure"], "warning"]]);
    assert.match(answer.warnings![0]!.reason, /From 0 to 1 s/);
    assert.equal(missOf(answer.value.values, 1, () => 0), 0);
    assert.ok(answer.value.values.times.length <= 17, `${answer.value.values.times.length}`);
  });

  test("a distance rate uses its acceleration bound and costs no extra piece", (): void => {
    const answer = trace([arm], 1, { type: "rate", of: { type: "distance", from: WORLD, to: { type: "body", body: "arm" }, along: X } }, 0.001);
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings ?? [], []);
    assert.equal(answer.value.values.times.length, 2);
    assert.ok(missOf(answer.value.values, 1, () => 0.5) < 1e-9);
  });

  test("a turning rate is bounded through half a turn without unwrapping its values", () => {
    const answer = trace(
      [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.1 }), values: { hub: [179, 2, 0.1] } }], 1,
      { type: "rate", of: {
        type: "angle", a: WORLD, axisA: X, b: { type: "body", body: "cart", frame: "tread" },
        axisB: { x: 0, y: 0, z: -1 }, about: Z,
      } }, 0.01,
    );
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings ?? [], []);
    assert.ok(missOf(answer.value.values, 1, (t) => 2 + 0.2 * t) <= 0.01);
  });

  test("a numerically differentiated second rate keeps the warning and costs no extra piece", () => {
    const answer = trace([arm], 1, { type: "rate", of: { type: "rate", of: {
      type: "distance", from: WORLD, to: { type: "body", body: "arm" }, along: X,
    } } }, 0.001);
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind }) => kind), ["undecided"]);
    assert.equal(answer.value.values.times.length, 2);
    assert.ok(missOf(answer.value.values, 1, () => 0) < 1e-9);
  });
});

interface ICase {
  readonly name: string;
  readonly bodies: readonly playStated.IBody[];
  readonly end: number;
  readonly tolerance: number;
  readonly measure: IAutoMovieStagingMeasure;
  readonly wanted: (second: number) => number;
}
