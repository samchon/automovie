import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolidCycle } from "./AutoMovieGeometrySolidCycle";
import type { IAutoMovieSolidCycle } from "./IAutoMovieSolidCycle";

describe("AutoMovieGeometrySolidCycle", (): void => {
  test("verifies piece, divide, held, copy, kept, prepare, station, foot, centre and shift across scales and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const square: IAutoMovieSolidCycle.ICycle = {
        kind: "hole",
        vertices: [0, 1, 2, 3],
        chart: [
          [0, 0],
          [10 * scale, 0],
          [10 * scale, 10 * scale],
          [0, 10 * scale],
        ],
        neighbours: [
          { face: -1, from: [0, 0], to: [10 * scale, 0] },
          { face: -1, from: [10 * scale, 0], to: [10 * scale, 10 * scale] },
          { face: -1, from: [10 * scale, 10 * scale], to: [0, 10 * scale] },
          { face: -1, from: [0, 10 * scale], to: [0, 0] },
        ],
        exact: {
          count: 4,
          kept: (u: number, v: number) => ({
            success: true,
            value: u <= 0 || u >= 10 * scale || v <= 0 || v >= 10 * scale,
          }),
          across: (u: number, v: number) => ({
            success: true,
            value: { u, v },
          }),
        },
      };

      const ctr = AutoMovieGeometrySolidCycle.centre(square);
      assert.ok(Math.abs(ctr[0] - 5 * scale) <= 1e-12 * scale);
      assert.ok(Math.abs(ctr[1] - 5 * scale) <= 1e-12 * scale);

      const p0 = AutoMovieGeometrySolidCycle.piece(square, 0);
      const p0Rev = AutoMovieGeometrySolidCycle.piece(square, 0, true);
      assert.ok(p0 !== null && p0Rev !== null && p0Rev.sense === -p0.sense);

      const copied = AutoMovieGeometrySolidCycle.copy(square);
      AutoMovieGeometrySolidCycle.divide(copied, 0);
      assert.equal(AutoMovieGeometrySolidCycle.piece(copied, 0), null);
      assert.equal(AutoMovieGeometrySolidCycle.piece(copied, 1), null);
      assert.ok(AutoMovieGeometrySolidCycle.piece(copied, 2) !== null);
      // Original cycle unchanged by editing its copy
      assert.equal(square.segments, undefined);

      const keptInside = AutoMovieGeometrySolidCycle.kept(square, 5 * scale, 5 * scale, undefined);
      const keptOutside = AutoMovieGeometrySolidCycle.kept(square, 20 * scale, 5 * scale, undefined);
      assert.equal(keptInside.success, true);
      assert.equal(keptOutside.success, true);
      if (keptInside.success) assert.equal(keptInside.value, false);
      if (keptOutside.success) assert.equal(keptOutside.value, true);

      const heldInside = AutoMovieGeometrySolidCycle.held(square, 5 * scale, 5 * scale, undefined);
      const heldEdited = AutoMovieGeometrySolidCycle.held(copied, 20 * scale, 5 * scale, undefined);
      assert.equal(heldInside.success && heldInside.value, false);
      assert.equal(heldEdited.success && heldEdited.value, true);

      const prep = AutoMovieGeometrySolidCycle.prepare(square, undefined);
      assert.equal(prep.success, true);
      if (prep.success) {
        const r = prep.value(20 * scale, 5 * scale);
        assert.equal(r.success && r.value, true);
      }

      const ft = AutoMovieGeometrySolidCycle.foot(square, 5 * scale, -2 * scale, undefined);
      assert.equal(ft.segment, 0);
      assert.ok(Math.abs(ft.share - 0.5) <= 1e-12);
      assert.ok(Math.abs(ft.distance - 2 * scale) <= 1e-12 * scale);

      // Periodic winding start cycle + station + shift
      const period: number = 2 * Math.PI;
      const winding: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart"> = {
        kind: "start",
        chart: [
          [10 * scale, 0],
          [12 * scale, Math.PI / 2],
          [14 * scale, Math.PI],
          [12 * scale, 1.5 * Math.PI],
        ],
      };
      const st = AutoMovieGeometrySolidCycle.station(winding, Math.PI, period);
      assert.ok(Math.abs(st - 14 * scale) <= 1e-12 * scale);
      const shifted = AutoMovieGeometrySolidCycle.shift(3 * Math.PI, 0, period);
      assert.ok(Math.abs(Math.abs(shifted) - Math.PI) <= 1e-12);
      assert.equal(AutoMovieGeometrySolidCycle.shift(5, 0, undefined), 5);
    }

    // Empty chart foot yields infinite distance; piece without exact yields null
    assert.equal(AutoMovieGeometrySolidCycle.foot({ chart: [] }, 0, 0, undefined).distance, Infinity);
    assert.equal(
      AutoMovieGeometrySolidCycle.piece({ kind: "hole", chart: [[0, 0], [1, 0], [0, 1]] }, 0),
      null,
    );
  });
});
