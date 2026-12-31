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

    // Refusals: non-increasing angle, a station before the domain
    const angleParam: IAutoMovieConstructionOutlineParameter = {
      type: "angle",
      bottom: 0,
      top: 100,
    };
    assert.equal(
      AutoMovieGeometryViewParameter.prepare({ type: "angle", bottom: 10, top: 10 }).success,
      false,
    );
    assert.throws(() => AutoMovieGeometryViewParameter.at(angleParam, -5));
    assert.equal(AutoMovieGeometryViewParameter.inverseJet(angleParam, -5), null);
    assert.equal(AutoMovieGeometryViewParameter.jet(angleParam, 0), null);
    assert.equal(AutoMovieGeometryViewParameter.transferJet(angleParam, undefined, -5), null);
  });

  test("guarantees O(1) per-call evaluation, boundary tolerances, prepare isolation, and edit/undo parity", (): void => {
    const rawAngle: IAutoMovieConstructionOutlineParameter = {
      type: "angle",
      bottom: 10,
      top: 110,
    };
    const preparedRes = AutoMovieGeometryViewParameter.prepare(rawAngle);
    assert.equal(preparedRes.success, true);
    if (!preparedRes.success || preparedRes.value === undefined) return;
    assert.notEqual(preparedRes.value, rawAngle);
    assert.deepEqual(preparedRes.value, rawAngle);

    // Endpoint tolerance admits tiny outside roundoff and clamps at() cleanly, while farther throws.
    const tinyBelow: number = 10 - 1e-13;
    assert.equal(AutoMovieGeometryViewParameter.contains(preparedRes.value, tinyBelow), true);
    assert.equal(
      AutoMovieGeometryViewParameter.at(preparedRes.value, tinyBelow),
      AutoMovieGeometryViewParameter.at(preparedRes.value, 10),
    );
    assert.equal(AutoMovieGeometryViewParameter.contains(preparedRes.value, 9), false);
    assert.throws(() => AutoMovieGeometryViewParameter.at(preparedRes.value, 9));

    // O(1) property reads on parameter descriptor across repeated probes.
    let propReads: number = 0;
    const observedParam: IAutoMovieConstructionOutlineParameter = new Proxy(preparedRes.value, {
      get(target, prop, receiver) {
        ++propReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const probeStation: number = 60;
    const x = AutoMovieGeometryViewParameter.at(observedParam, probeStation);
    const invS = AutoMovieGeometryViewParameter.station(observedParam, x);
    const rep = AutoMovieGeometryViewParameter.jetRepresentable(observedParam, probeStation);
    const j = AutoMovieGeometryViewParameter.jet(observedParam, probeStation);
    const invJ = AutoMovieGeometryViewParameter.inverseJet(observedParam, probeStation);
    const trJ = AutoMovieGeometryViewParameter.transferJet(observedParam, observedParam, probeStation);
    assert.ok(propReads <= 40);
    assert.ok(Math.abs(invS - probeStation) <= 1e-11);
    assert.equal(rep, true);
    assert.deepEqual(trJ, [1, 0]);

    // Edit-then-undo parity across all parameter operations.
    const editedAngle: IAutoMovieConstructionOutlineParameter = {
      type: "angle",
      bottom: 10,
      top: 210,
    };
    const editedPrepared = AutoMovieGeometryViewParameter.prepare(editedAngle);
    const restoredPrepared = AutoMovieGeometryViewParameter.prepare({
      type: "angle",
      bottom: 10,
      top: 110,
    });
    assert.equal(editedPrepared.success, true);
    assert.equal(restoredPrepared.success, true);
    if (editedPrepared.success && restoredPrepared.success) {
      assert.notEqual(
        AutoMovieGeometryViewParameter.at(editedPrepared.value, probeStation),
        x,
      );
      assert.equal(AutoMovieGeometryViewParameter.at(restoredPrepared.value, probeStation), x);
      assert.equal(AutoMovieGeometryViewParameter.station(restoredPrepared.value, x), invS);
      assert.deepEqual(AutoMovieGeometryViewParameter.jet(restoredPrepared.value, probeStation), j);
      assert.deepEqual(
        AutoMovieGeometryViewParameter.inverseJet(restoredPrepared.value, probeStation),
        invJ,
      );
      assert.deepEqual(
        AutoMovieGeometryViewParameter.transferJet(
          restoredPrepared.value,
          restoredPrepared.value,
          probeStation,
        ),
        trJ,
      );
    }
  });
});
