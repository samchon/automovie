import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { propAct } from "./propAct";

test.each([12, 24])("each hand reads each change once across %i strokes", (count) => {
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
  const stage = withStageCompiler.fresh(() => row.stage("f-average"));
  const gestures = stage.statements.filter(({ id }) => id === "gesture");
  assert.equal(gestures.length, 1);
  const gesture = gestures[0]!;
  assert.ok(gesture.type === "group");
  const way = findStatement(gesture, "way", "group");
  assert.equal(way.statements.filter(({ id }) => id.startsWith("shape")).length, count);
  for (let i = 0; i < count; ++i) {
    const shape = findStatement(way, `shape${i}/way`, "group");
    const bends = shape.statements.map((goal) => {
      assert.ok(goal.type === "goal" && goal.aim.type === "measure" && goal.aim.measure.type === "coordinate");
      const { measure, within, tolerance } = goal.aim;
      assert.equal(within.least, within.most);
      return { coordinate: measure.coordinate, value: within.least, spread: tolerance };
    });
    assert.deepEqual(bends, [
      ...fingerBends("left", i < 4 ? FINGERS.fist : FINGERS.one),
      ...fingerBends("right", i >= 1 && i < 7 ? FINGERS.eased : {}),
    ], "shape at " + i);
  }
  // Two sides, one search for the first use, one place and one pose per stroke.
  assert.ok(reads <= 6 * count, `${reads} reads for ${count} strokes`);
});

test.each([12, 24])("a slide reads each of %i point delays once", (count) => {
  let reads = 0;
  const rows = Array.from({ length: count }, (_, i): propAct.IPoint => {
    const point: propAct.IPoint = [i / 100, -i / 100, i % 3 === 0 ? 0 : 0.25];
    return new Proxy(point, {
      get(target, key, receiver) {
        if (key === "2") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
  });
  const slide = propAct.slides({
    id: "draw", from: STAGE_START, end: onPart("hand"), on: onPart("board"),
    points: [rows[0]!, rows[1]!, ...rows.slice(2)],
  });
  const way = findStatement(slide, "way", "group");
  assert.equal(way.statements.filter(({ type }) => type === "path").length, 1);
  const { course } = findStatement(way, "way", "path");
  assert.ok(course.type === "points");
  assert.equal(course.points.length, count);
  for (const [i, point] of course.points.entries()) {
    assert.deepEqual(point.place, { x: i / 100, y: 0, z: -i / 100 });
    assert.deepEqual(point.at, at("draw/contact", (i - Math.floor(i / 3)) / 4));
  }
  const end = findStatement(slide, "end", "instant");
  assert.deepEqual(end.bounds, [{ after: at("@Contact/contact"), least: 0, prefers: count / 6 }]);
  assert.equal(reads, count);
});
