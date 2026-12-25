import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewParameter } from "./AutoMovieGeometryViewParameter";

describe("AutoMovieGeometryViewParameter", (): void => {
  test("verifies prepare, at, contains, jetRepresentable, station, jet, inverseJet and transferJet across scales and refusals", (): void => {
    // Identity (undefined parameter)
    assert.equal(AutoMovieGeometryViewParameter.prepare(undefined).success, true);
    assert.equal(AutoMovieGeometryViewParameter.at(undefined, 7), 7);
    assert.equal(AutoMovieGeometryViewParameter.contains(undefined, -100), true);
    assert.equal(AutoMovieGeometryViewParameter.station(undefined, 7), 7);
    assert.deepEqual(AutoMovieGeometryViewParameter.jet(undefined, 7), [1, 0]);
    assert.deepEqual(AutoMovieGeometryViewParameter.inverseJet(undefined, 7), [1, 0]);
    assert.deepEqual(AutoMovieGeometryViewParameter.transferJet(undefined, undefined, 7), [1, 0]);

    for (const scale of [0.1, 1, 10]) {
      const rootBottom: IAutoMovieConstructionOutlineParameter = {
        type: "root",
        end: "bottom",
        pole: 0,
      };
      const angle: IAutoMovieConstructionOutlineParameter = {
        type: "angle",
        bottom: 0,
        top: 100 * scale,
      };
      assert.equal(AutoMovieGeometryViewParameter.prepare(rootBottom).success, true);
      assert.equal(AutoMovieGeometryViewParameter.prepare(angle).success, true);

      const sMid: number = 50 * scale;
      assert.equal(AutoMovieGeometryViewParameter.contains(rootBottom, sMid), true);
      assert.equal(AutoMovieGeometryViewParameter.contains(angle, sMid), true);
      assert.equal(AutoMovieGeometryViewParameter.contains(angle, -10 * scale), false);

      const xRoot: number = AutoMovieGeometryViewParameter.at(rootBottom, sMid);
      const xAngle: number = AutoMovieGeometryViewParameter.at(angle, sMid);
      assert.ok(Math.abs(AutoMovieGeometryViewParameter.station(rootBottom, xRoot) - sMid) <= 1e-9 * scale);
      assert.ok(Math.abs(AutoMovieGeometryViewParameter.station(angle, xAngle) - sMid) <= 1e-9 * scale);

      assert.equal(AutoMovieGeometryViewParameter.jetRepresentable(rootBottom, sMid), true);
      assert.equal(AutoMovieGeometryViewParameter.jetRepresentable(angle, sMid), true);
      assert.equal(AutoMovieGeometryViewParameter.jetRepresentable(rootBottom, Number.MIN_VALUE), false);

      const jRoot = AutoMovieGeometryViewParameter.jet(rootBottom, sMid);
      const jAngle = AutoMovieGeometryViewParameter.jet(angle, sMid);
      const invRoot = AutoMovieGeometryViewParameter.inverseJet(rootBottom, sMid);
      const invAngle = AutoMovieGeometryViewParameter.inverseJet(angle, sMid);
      assert.ok(jRoot !== null && invRoot !== null);
      assert.ok(Math.abs(jRoot![0] * invRoot![0] - 1) <= 1e-11);
      assert.ok(jAngle !== null && invAngle !== null);
      assert.ok(Math.abs(jAngle![0] * invAngle![0] - 1) <= 1e-11);

      // Pole limit of inverseJet and symbolic transferJet at shared pole
      const invAtPole = AutoMovieGeometryViewParameter.inverseJet(rootBottom, 0);
      assert.deepEqual(invAtPole, [0, 2]);
      const trAtPole = AutoMovieGeometryViewParameter.transferJet(rootBottom, angle, 0);
      assert.ok(trAtPole !== null && trAtPole[0] > 0);
      const trMid = AutoMovieGeometryViewParameter.transferJet(angle, rootBottom, sMid);
      assert.ok(trMid !== null && Number.isFinite(trMid[0]));
    }

    // Refusals: NaN pole, non-increasing angle, NaN station
    const angleParam: IAutoMovieConstructionOutlineParameter = {
      type: "angle",
      bottom: 0,
      top: 100,
    };
    assert.equal(
      AutoMovieGeometryViewParameter.prepare({ type: "root", end: "bottom", pole: Number.NaN }).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewParameter.prepare({ type: "angle", bottom: 10, top: 10 }).success,
      false,
    );
    assert.throws(() => AutoMovieGeometryViewParameter.at(angleParam, -5));
    assert.throws(() => AutoMovieGeometryViewParameter.at(angleParam, Number.NaN));
    assert.equal(AutoMovieGeometryViewParameter.inverseJet(angleParam, Number.NaN), null);
    assert.equal(AutoMovieGeometryViewParameter.inverseJet(angleParam, -5), null);
    assert.equal(AutoMovieGeometryViewParameter.jet(angleParam, 0), null);
    assert.equal(AutoMovieGeometryViewParameter.transferJet(angleParam, undefined, -5), null);
  });
});
