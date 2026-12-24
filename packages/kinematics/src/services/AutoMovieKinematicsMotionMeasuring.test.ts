import type {
  IAutoMovieMeasured,
  IAutoMovieMotionInterval,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { askBoom } from "../internal/test/askBoom";
import { writeBoom } from "../internal/test/writeBoom";
import { AutoMovieKinematicsMotionMeasuring } from "./AutoMovieKinematicsMotionMeasuring";

describe("A measure of a motion", (): void => {
  const angle: IAutoMovieStagingMeasure = { type: "coordinate", coordinate: { body: "excavator", of: "boom" } };
  const measure = (measured: IAutoMovieStagingMeasure, interval: IAutoMovieMotionInterval, question: AutoMovieKinematicsMotionMeasuring.IQuestion | null = null): IAutoMovieMeasured => {
    const { staging, schedule, motion } = writeBoom(30);
    return acceptStaged(AutoMovieKinematicsMotionMeasuring.measure({
      staging, schedule, motion, interval, question, measure: 0, side: "right", resolution: 0.1,
      statement: askBoom(staging, { type: "within", measure: measured, within: { most: 0 }, tolerance: 0.1 }),
    }));
  };

  test("the highest value between two knots is inside the bounds", (): void => {
    const { unit, spans } = measure(angle, { start: 0, end: 6 });
    assert.equal(unit, "deg");
    const known = spans.filter((span) => span.type === "known");
    assert.equal(known.length, spans.length);
    const most: number = Math.max(...known.map((span) => span.most));
    assert.ok(most >= 30 && most <= 30.1);
    spans.forEach((span, index) => assert.equal(span.interval.start, spans[index - 1]?.interval.end ?? 0));
    assert.equal(spans.at(-1)?.interval.end, 6);
  });

  test("a question ends where its answer is known", (): void => {
    const all: number = measure(angle, { start: 0, end: 6 }).spans.length;
    const asked: number = measure(angle, { start: 0, end: 6 }, { within: { most: 90 }, tolerance: 0 }).spans.length;
    assert.ok(asked <= all && asked === 1);
  });

  test("one instant has one value, and so has its rate", (): void => {
    const [value] = measure(angle, { start: 2, end: 2 }).spans;
    assert.ok(value?.type === "known" && Math.abs(value.first - (-20 + 200 / 3 - 200 / 9)) < 1e-9);
    const [rate] = measure({ type: "rate", of: angle }, { start: 0, end: 0 }).spans;
    assert.ok(rate?.type === "known" && Math.abs(rate.first - 100 / 3) < 1e-9);
  });

  test("what the rig does not state is unknown and not 0", (): void => {
    const { spans } = measure({ type: "effort", coordinate: { body: "excavator", of: "slew" } }, { start: 0, end: 6 });
    assert.ok(spans.length > 0 && spans.every((span) => span.type === "unknown" && span.missing.length > 0));
  });
});
