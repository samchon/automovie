import type { IAutoMovieResolvedRig, IAutoMovieRig, IAutoMovieRigChannel, IAutoMovieTolerance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_RIG } from "../internal/test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../internal/test/FOUR_LEGGED_RIG";
import { SIX_LEGGED_RIG } from "../internal/test/SIX_LEGGED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsCoordinateTolerance } from "./AutoMovieKinematicsCoordinateTolerance";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";

const TOLERANCE: IAutoMovieTolerance = { distance: 0.002, angle: 0.3, time: 0.004 };

describe("When two values of a coordinate are one", (): void => {
  const admit = (rig: IAutoMovieRig): IAutoMovieResolvedRig => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
  const read = (rig: IAutoMovieResolvedRig, coordinate: number): number =>
    AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance: TOLERANCE });

  test("a tighter staging angle also bounds the permitted overrun of a joint", (): void => {
    const rig = admit(EXCAVATOR_RIG);
    const coordinate = rig.coordinates.findIndex(({ link, unit }) => link >= 0 && unit === "deg");
    assert.ok(coordinate >= 0);
    for (const angle of [0.01, 0.005, 0.01])
      assert.equal(AutoMovieKinematicsCoordinateTolerance.allowance({
        rig, coordinate, tolerance: { ...TOLERANCE, angle },
      }), angle);
  });

  test("turns and lengths of unlike rigs have the tolerance of the staging", (): void => {
    for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG, SIX_LEGGED_RIG].map(admit))
      rig.coordinates.forEach(({ link, unit }, coordinate) => {
        if (link < 0) return;
        assert.equal(read(rig, coordinate), unit === "m" ? TOLERANCE.distance : TOLERANCE.angle);
      });
  });

  test("a turn may pass its range by 0.001 rad, and a slide and a channel by their tolerance", (): void => {
    for (const rig of [EXCAVATOR_RIG, FOUR_LEGGED_RIG, SIX_LEGGED_RIG].map(admit))
      rig.coordinates.forEach(({ link, unit }, coordinate) => {
        const allowance: number = AutoMovieKinematicsCoordinateTolerance.allowance({ rig, coordinate, tolerance: TOLERANCE });
        if (link >= 0 && unit === "deg") assert.ok(Math.abs((allowance * Math.PI) / 180 - 0.001) < 1e-15);
        else assert.equal(allowance, read(rig, coordinate));
      });
  });

  test("a channel has its own, then a thousandth of its range, and 0 without one", (): void => {
    const channel = (one: Omit<IAutoMovieRigChannel, "id" | "rest">): number => {
      const rig: IAutoMovieResolvedRig = admit({ ...SIX_LEGGED_RIG, channels: [{ id: "lamp", rest: 0, ...one }] });
      return read(rig, rig.coordinates.findIndex(({ of }) => of === "lamp"));
    };
    assert.equal(channel({ unit: "1", range: { least: -2, most: 6 }, tolerance: 0.25 }), 0.25);
    assert.equal(channel({ unit: "1", range: { least: -2, most: 6 } }), 0.008);
    const full = { least: -Number.MAX_VALUE, most: Number.MAX_VALUE };
    assert.equal(channel({ unit: "1", range: full }), Number.MAX_VALUE * 0.002);
    assert.equal(channel({ unit: "1", range: full, tolerance: 0.125 }), 0.125);
    const strict = AutoMovieKinematicsRigAdmission.admit({
      rig: { ...SIX_LEGGED_RIG, channels: [{ id: "lamp", rest: 0, unit: "1", range: full, tolerance: 0 }] },
    });
    assert.equal(strict.success, false);
    assert.equal(channel({ unit: "1", range: null }), 0);
    assert.equal(channel({ unit: "m", range: null }), TOLERANCE.distance);
  });

  test("staging composes positive finite spatial tolerances with the 0.001 s clock policy and fails closed otherwise", (): void => {
    assert.equal(AutoMovieKinematicsCoordinateTolerance.DEFAULT_CLOCK_TOLERANCE, 0.001);
    assert.deepEqual(
      AutoMovieKinematicsCoordinateTolerance.staging({ distance: 0.0025, angle: 0.5 }),
      { distance: 0.0025, angle: 0.5, time: 0.001 },
    );
    assert.equal(AutoMovieKinematicsCoordinateTolerance.staging(null), null);
    assert.equal(AutoMovieKinematicsCoordinateTolerance.staging({ distance: 0, angle: 0.5 }), null);
    assert.equal(AutoMovieKinematicsCoordinateTolerance.staging({ distance: -0.001, angle: 0.5 }), null);
    assert.equal(AutoMovieKinematicsCoordinateTolerance.staging({ distance: Number.NaN, angle: 0.5 }), null);
    assert.equal(AutoMovieKinematicsCoordinateTolerance.staging({ distance: 0.001, angle: 0 }), null);
    assert.equal(AutoMovieKinematicsCoordinateTolerance.staging({ distance: 0.001, angle: Infinity }), null);
  });

  test.each([8, 16])("%i staging edits read each measurement once and preserve prior answers", (count) => {
    let reads = 0;
    let scale = 1;
    const spatial = {
      get distance() { ++reads; return scale * 0.002; },
      get angle() { ++reads; return scale * 0.25; },
    };
    const first = AutoMovieKinematicsCoordinateTolerance.staging(spatial);
    for (let i = 0; i < count; ++i) {
      scale = [2, 0, Infinity, 1][i % 4]!;
      const result = AutoMovieKinematicsCoordinateTolerance.staging(spatial);
      assert.deepEqual(result, scale === 1 || scale === 2
        ? { distance: scale * 0.002, angle: scale * 0.25, time: 0.001 }
        : null);
      assert.deepEqual(first, { distance: 0.002, angle: 0.25, time: 0.001 });
    }
    assert.equal(reads, 2 * (count + 1));
  });
});
