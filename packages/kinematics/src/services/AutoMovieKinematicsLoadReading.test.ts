import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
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
    assert.ok(AutoMovieGeometryMath.hypot(x, z) < 1e-6 * weight);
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

  test("repeated statement occurrences with the same address path and different passes resolve distinctly", (): void => {
    const lightRig: IAutoMovieRig = {
      type: "rig",
      id: "crate",
      materials: [],
      sites: [],
      links: [
        {
          id: "body",
          mass: {
            mass: 100,
            centre: { x: 0, y: 0.5, z: 0 },
            moments: { x: 1, y: 1, z: 1 },
            products: { x: 0, y: 0, z: 0 },
          },
          solids: [],
        },
      ],
    };
    const groundAt = (x: number, z: number): IAutoMovieResolvedFrame => ({
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: {
        position: { x, y: 0, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    });
    const crateFrame: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 2,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const { staging, schedule }: relateBodies.IRelated = relateBodies({
      end: 2,
      bodies: [
        { rig: GROUND_RIG, fixed: true },
        { rig: FOUR_LEGGED_RIG, id: "heavy" },
        { rig: lightRig, id: "light" },
      ],
      relations: [
        { id: "pass0", a: groundAt(1, centre), b: on(1), lead: 1, to: 1 },
        { id: "pass1", a: groundAt(2, 0), b: crateFrame, lead: 1, to: 1 },
      ],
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

    // Assign identical `address.path` with distinct `address.passes` (`[0]` vs `[1]`), plus a trailing
    // duplicate of `[0]` so first-occurrence-wins semantics (matching `sameAddress`) are also guarded.
    const pass0Address: IAutoMovieStagingAddress = { path: ["repeat", "held"], passes: [0] };
    const pass1Address: IAutoMovieStagingAddress = { path: ["repeat", "held"], passes: [1] };
    const statements = [
      { ...staging.statements[0]!, address: pass0Address },
      { ...staging.statements[1]!, address: pass1Address },
      ...staging.statements.slice(2),
      { ...staging.statements[1]!, address: pass0Address },
    ];
    const sharedPathStaging = { ...staging, statements };
    const sharedPathMotion: IAutoMovieStagedMotion = {
      ...motion,
      relations: [
        { ...motion.relations[0]!, statement: pass0Address },
        { ...motion.relations[1]!, statement: pass1Address },
      ],
    };

    const readOnce = AutoMovieKinematicsLoadReading.read({
      staging: sharedPathStaging,
      schedule,
      motion: sharedPathMotion,
      second: 0.5,
      side: "right",
    });
    const prepared = AutoMovieKinematicsLoadReading.prepare({
      staging: sharedPathStaging,
      schedule,
      motion: sharedPathMotion,
    });
    const readPrepared = prepared.read(0.5, "right");

    assert.equal(readOnce.length, 2);
    assert.deepEqual(readPrepared, readOnce);
    assert.ok(readOnce[0]?.type === "loaded");
    assert.ok(readOnce[1]?.type === "loaded");
    // Pass [0] holds the 480 kg body; pass [1] holds the 100 kg body.
    assert.ok(
      Math.abs(readOnce[0].force.y - 480 * 9.81) < 0.01 * 480 * 9.81,
      `pass [0] expected ~${480 * 9.81} N, got ${readOnce[0].force.y}`,
    );
    assert.ok(
      Math.abs(readOnce[1].force.y - 100 * 9.81) < 0.01 * 100 * 9.81,
      `pass [1] expected ~${100 * 9.81} N, got ${readOnce[1].force.y}`,
    );
  });

  test("prepare builds bearing preparation once across multiple timestamp reads", (): void => {
    const given = stand(FOUR_LEGGED_RIG);
    let phaseReads: number = 0;
    const reader = AutoMovieKinematicsLoadReading.prepare({
      ...given,
      schedule: {
        ...given.schedule,
        phases: given.schedule.phases.map((phase) => ({
          ...phase,
          get relations(): Int32Array {
            ++phaseReads;
            return phase.relations;
          },
        })),
      },
    });
    const timestamps: readonly number[] = [0.9, 0.1, 0.5, 0.5, 0.25, 0.75, 1.1, 1.5, 1.9];
    for (const second of timestamps) {
      const actual = reader.read(second, "right");
      const expected = AutoMovieKinematicsLoadReading.read({
        ...given,
        second,
        side: "right",
      });
      assert.deepEqual(actual, expected);
    }
    assert.equal(phaseReads, 1, "prepare the active phase once and skip the inactive phase");
  });
});
