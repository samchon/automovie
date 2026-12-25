import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { GROUND_RIG } from "../internal/test/GROUND_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { standBodies } from "../internal/test/standBodies";
import { AutoMovieKinematicsLoadReading } from "./AutoMovieKinematicsLoadReading";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";

// The torso and both pairs of legs put the line of weight here along Z.
const centre: number = (40 * 0.5 + 160 + 50 * 1.3 - 50 * 0.3) / 480;
const on = (body: number): IAutoMovieResolvedFrame => ({
  type: "fixed",
  body,
  link: 0,
  site: -1,
  transform: {
    position: { x: body === 0 ? 1 : 0, y: 0, z: centre },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
});

/** One body that a relation holds on the ground from 0 to 1 s. */
const stand = (
  rig: IAutoMovieRig,
): Pick<AutoMovieKinematicsLoadReading.IProps, "staging" | "schedule" | "motion"> => {
  const { staging, schedule }: relateBodies.IRelated = relateBodies({
    end: 2,
    bodies: [{ rig: GROUND_RIG, fixed: true }, { rig }],
    relations: [{ id: "held", a: on(0), b: on(1), lead: 1, to: 1 }],
  });
  const motion: IAutoMovieStagedMotion = acceptStaged(
    AutoMovieKinematicsMotionWriting.write({
      staging,
      schedule,
      pieces: standBodies({ staging, schedule }),
      loose: [],
      events: [],
    }),
  );
  return { staging, schedule, motion };
};

describe("Load of the relations of a motion at one second", (): void => {
  test("a body at rest is held with its weight, and by nothing once the relation ends", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    // 480 kilograms under the gravity of the staging.
    const weight: number = 480 * 9.81;
    const [load] = AutoMovieKinematicsLoadReading.read({ ...given, second: 0.5, side: "right" });
    assert.ok(load?.type === "loaded");
    const { x, y, z } = load.force;
    assert.ok(Math.hypot(x, z) < 1e-6 * weight);
    assert.ok(Math.abs(y - weight) < 0.01 * weight);
    assert.deepEqual(AutoMovieKinematicsLoadReading.read({ ...given, second: 1.5, side: "right" }), [null]);
  });

  test("a force that is over its bound from the begin is found there, and one below it nowhere", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    const over = (most: number): AutoMovieKinematicsLoadReading.IOver =>
      AutoMovieKinematicsLoadReading.over({ ...given, relation: 0, interval: { start: 0, end: 2 }, most });
    assert.deepEqual(over(1), { second: 0, missing: null });
    assert.deepEqual(over(1e9), { second: null, missing: null });
  });
});
