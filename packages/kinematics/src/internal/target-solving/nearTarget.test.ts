import type { IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { nearTarget } from "./nearTarget";

test("a target keeps an earlier joint pose until a curve takes over", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "y", "x", "y"], 1, 0), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", 1)],
  }, (timed) => {
    const interval = { start: 0, end: 1 };
    const piece = {
      body: 0, interval, holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [null, null, standCurve("scalar", [15], interval), null],
      still: Float64Array.of(0, 0, 0, 25),
    };
    const target = {
      second: 0.75, statements: [], roots: [],
      open: [{ body: 0, root: false, coordinates: Int32Array.of(1) }],
    };
    const initial = nearTarget(timed, [piece], target, () => false, () => false, []);
    assert.ok(initial.success);
    const earlier = { ...initial.value.bodies[0]!, values: Float64Array.of(-10, 30, 45, 60) };
    const result = nearTarget(timed, [piece], target, () => false, (_, axis) => axis === 3, [
      { second: 0.4, pose: { bodies: [earlier] }, parts: [], asked: [] },
    ]);
    assert.ok(result.success);
    // Unwritten pose, open hinge, laid curve and earlier base, respectively.
    assert.deepEqual(Array.from(result.value.bodies[0]!.values), [-10, 0, 15, 25]);
  });
});

test("a root starts from the same place for a past tip and its fixed world point", (): void => {
  const tip = onBody("arm", "tip");
  const held: IAutoMovieFrameReference = { type: "held", frame: tip, at: atMoment("begin") };
  const fixed: IAutoMovieFrameReference = {
    type: "offset", from: TRIAL_WORLD,
    by: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const placed = startAt(fixed);
  assert.deepEqual(placed, { x: 0, y: 3, z: 1 });
  // Neither the current tip nor a pose yet to come can place its own root.
  const live = { x: 2, y: 3, z: 4 };
  assert.deepEqual(startAt(tip), live);
  for (const at of ["target", "end"])
    assert.deepEqual(startAt({ type: "held", frame: tip, at: atMoment(at) }, 2), live);
  assert.deepEqual(startAt(held), placed);
  assert.deepEqual(startAt(held, 2), placed);

  function startAt(reference: IAutoMovieFrameReference, end = 1): IAutoMovieVector3 {
    return withTimed({
      ...TRIAL_SETTING, id: "return", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0))],
      statements: [
        momentAt("begin", 0), ...(end > 1 ? [momentAt("target", 1)] : []), momentAt("end", end),
        {
          type: "goal", id: "over", when: { type: "moment", at: atMoment(end > 1 ? "target" : "end") },
          aim: { type: "frame", in: reference, frame: onBody("arm"), hold: { y: { type: "open" } } },
        },
      ],
    }, (timed) => {
      const interval = { start: 0, end };
      const piece = {
        body: 0, interval, holder: -1,
        place: lineCurve("place", 0, end, [0, 0, 0], [2 * end, 3 * end, 4 * end]),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null], still: Float64Array.of(0),
      };
      const target = { second: 1, statements: [end > 1 ? 3 : 2], roots: [0], open: [{ body: 0, root: true, coordinates: new Int32Array(0) }] };
      const result = nearTarget(timed, [piece], target, () => false, () => false, []);
      assert.ok(result.success);
      return result.value.bodies[0]!.root.position;
    });
  }
});
