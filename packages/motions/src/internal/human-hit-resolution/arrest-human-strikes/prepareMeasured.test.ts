import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { composeHumanSegment } from "../../part-composition/composeHumanSegment";
import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import { preparedCurve } from "../../test/motions/preparedCurve";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { prepareMeasured } from "./prepareMeasured";

describe("prepareMeasured", () => {
  test("provides a certified finite speed upper bound for a moving root and joint segment", async () => {
    const { state } = await standingPerformanceState();
    const base: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
    const body: IAutoMovieMotionHumanBody = base.performer.body;
    const motion = preparedMotion.of([
      {
        type: "root",
        start: 0,
        end: 1,
        position: preparedCurve.line(1, [0, 0.94, 0], [0, 0.94, 1.2]),
        rotation: preparedCurve.yaw(1, 30),
      },
      {
        type: "joint",
        bone: "rightUpperArm",
        start: 0,
        end: 1,
        blend: "replace",
        angles: preparedCurve.line(1, [0, 0, 0], [45, 0, 0]),
      },
    ]);
    const segment: IAutoMovieMotionHumanSegment = {
      ...base.segments[0]!,
      index: 0,
      entry: 0,
      offset: 0,
      entryTime: 0,
      end: 1,
      stops: [],
      anchors: undefined,
      transition: undefined,
      motion: { ...motion, end: 1 },
    };
    const person: IAutoMovieMotionHumanSegment.IPerson = {
      ...base,
      layers: [],
      overlays: [],
      holds: [],
      segments: [segment],
    };
    segment.composed = composeHumanSegment(person, segment);
    const measured = prepareMeasured(person, [], new Map())([]);
    const speed = measured.speed?.({ start: 0, end: 1, step: 1 / 60 }, [])(0.1, 0.9);
    assert.ok(
      speed !== undefined && Number.isFinite(speed) && speed > 1.2,
      `expected finite upper bound > 1.2 m/s, got ${String(speed)}`,
    );
    // Verify finite-difference distance change rate never exceeds the bound.
    const probe = { x: 0.3, y: 1.2, z: 0.6 };
    const dt: number = 1e-4;
    for (const t of [0.15, 0.5, 0.85]) {
      const rate: number =
        Math.abs(measured.distance(probe, t + dt, []) - measured.distance(probe, t, [])) / dt;
      assert.ok(
        rate <= speed + 1e-4,
        `distance rate ${rate} exceeded certified speed bound ${speed} at t=${t}`,
      );
    }
    assert.ok(body.bones.length > 0);
  });
});
