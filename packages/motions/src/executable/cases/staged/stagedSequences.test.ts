import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { propAct } from "./propAct";

test.each([12, 24])("each hand reads each change once across %i strokes", (count) => {
  const gesture = vi.spyOn(AutoMovieMotionGesture, "gesture");
  try {
    let reads = 0;
    const rows = Array.from({ length: count }, (_, i): handCase.IStroke => ({
      arrives: 0.25,
      hands: {
        get left() {
          ++reads;
          return i === 0 ? { fingers: FINGERS.fist } : i === 4 ? { fingers: FINGERS.one } : undefined;
        },
        get right() {
          ++reads;
          return i === 1 ? { fingers: FINGERS.eased } : i === 7 ? { fingers: {} } : undefined;
        },
      },
    }));
    const row = handCase("fingers", { strokes: [rows[0]!, ...rows.slice(1)] });
    withStageCompiler.fresh(() => row.stage("f-average"));
    assert.equal(gesture.mock.calls.length, 1);
    const strokes = gesture.mock.calls[0]![0].strokes;
    assert.equal(strokes.length, count);
    for (const [i, stroke] of strokes.entries()) {
      assert.deepEqual(stroke.shape, [
        ...fingerBends("left", i < 4 ? FINGERS.fist : FINGERS.one),
        ...fingerBends("right", i >= 1 && i < 7 ? FINGERS.eased : {}),
      ], "shape at " + i);
    }
    // Two sides, one search for the first use, one place and one pose per stroke.
    assert.ok(reads <= 6 * count, `${reads} reads for ${count} strokes`);
  } finally {
    gesture.mockRestore();
  }
});

test.each([12, 24])("a slide reads each of %i point delays once", (count) => {
  let reads = 0;
  const slide = vi.spyOn(AutoMovieMotionContact, "slide");
  const rows = Array.from({ length: count }, (_, i): propAct.IPoint => {
    const point: propAct.IPoint = [i / 100, -i / 100, i % 3 === 0 ? 0 : 0.25];
    return new Proxy(point, {
      get(target, key, receiver) {
        if (key === "2") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
  });
  try {
    propAct.slides({
      id: "draw", from: STAGE_START, end: onPart("hand"), on: onPart("board"),
      points: [rows[0]!, rows[1]!, ...rows.slice(2)],
    });
    assert.equal(slide.mock.calls.length, 1);
    const { way, lasts } = slide.mock.calls[0]![0];
    assert.equal(way.points.length, count);
    for (const [i, point] of way.points.entries()) {
      assert.deepEqual(point.place, { x: i / 100, y: 0, z: -i / 100 });
      assert.deepEqual(point.at, at("draw/contact", (i - Math.floor(i / 3)) / 4));
    }
    assert.equal(lasts, count / 6);
    assert.equal(reads, count);
  } finally {
    slide.mockRestore();
  }
});
