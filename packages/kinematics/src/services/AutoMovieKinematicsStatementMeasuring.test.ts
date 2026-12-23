import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingAddition,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("A statement on a pose", (): void => {
  const measure = (
    declared: IAutoMovieStaging, id: string, lift: number, moved: readonly Omit<AutoMovieKinematicsStatementMeasuring.IMoved, "statement">[] = [],
  ): AutoMovieKinematicsStatementMeasuring.IMeasured => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    const statement: number = staging.statements.findIndex((one) => one.address.path.at(-1) === id);
    const unknowns = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })).statements[statement]?.unknowns ?? [];
    const pose: IAutoMovieResolvedPose = {
      bodies: staging.bodies.map((body, index) => {
        const start = declared.bodies[index]?.start?.place ?? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        const root = index === 1 ? { ...start, position: { ...start.position, y: start.position.y + lift } } : start;
        return { body: index, root, values: Float64Array.from(body.rig.coordinates, (one) => one.rest), velocity: null, rates: null };
      }),
    };
    return acceptStaged(AutoMovieKinematicsStatementMeasuring.measure({
      staging, statement, pose, second: 0, side: "right", seconds: new Float64Array(staging.moments.length), kept: [], ways: [], bases: null, unknowns,
      moved: moved.map((one) => ({ ...one, statement })), solids: null,
    }));
  };

  test("a contact is off by the height that was added", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, id: string])[] = [
      [PERSON_LIFTS_STAGING, "left-stands"], [HORSE_TROTS_STAGING, "fore-left-bears"], [EXCAVATOR_DIGS_STAGING, "left-bears"],
    ];
    for (const [declared, id] of cases) {
      const [low, high] = [measure(declared, id, 0), measure(declared, id, 0.25)].map((one) => one.rows.find((row) => row.part === "y"));
      assert.ok(low && high);
      assert.equal(high.unit, "m");
      assert.ok(Math.abs(high.value - low.value - 0.25) < 1e-9);
    }
  });

  test("a frame that an addition moves is off by what it adds", (): void => {
    const sway: IAutoMovieStagingAddition = {
      type: "addition", id: "sways", location: HORSE_TROTS_STAGING.location, ramp: 0, law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0.25 }] },
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      on: [{ type: "frame", frame: { type: "body", body: "horse" }, in: { type: "world" }, move: { x: 0, y: 0.1, z: 0 } }],
    };
    const place = HORSE_TROTS_STAGING.bodies[1]?.start?.place;
    assert.ok(place);
    const at = { ...place, position: { ...place.position, y: place.position.y + 0.1 } };
    const { rows } = measure(
      { ...HORSE_TROTS_STAGING, statements: [...HORSE_TROTS_STAGING.statements, sway] }, "sways", 0, [{ target: 0, at, velocity: null, shift: true, turn: false }],
    );
    assert.equal(rows.length, 3);
    const upward = rows.find((row) => row.part === "y");
    assert.ok(upward && Math.abs(upward.least - upward.value - 0.1) < 1e-9);
  });

  test("the derivative agrees with the difference", (): void => {
    const [base, moved] = [measure(HORSE_TROTS_STAGING, "fore-left-bears", 0), measure(HORSE_TROTS_STAGING, "fore-left-bears", 1e-4)];
    const row: number = base.rows.findIndex((one) => one.part === "y");
    const width: number = base.derivative.length / base.rows.length;
    // The horse is the only body whose root is read and may move; its second shift is upward.
    const columns = Array.from({ length: width }, (_, column) => base.derivative[row * width + column] ?? 0);
    const slope: number = ((moved.rows[row]?.value ?? 0) - (base.rows[row]?.value ?? 0)) / 1e-4;
    assert.ok(columns.some((value) => Math.abs(value - slope) < 1e-6));
  });
});
