import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieGeometryViewJointedPath } from "./AutoMovieGeometryViewJointedPath";

describe("AutoMovieGeometryViewJointedPath", (): void => {
  test("verifies prepare, create and integrate across scales, axes and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const centres: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [0, 30 * scale, 0],
        [30 * scale, 30 * scale, 0],
      ];
      const halves: number[] = [4 * scale];
      const prepared = AutoMovieGeometryViewJointedPath.prepare(centres, halves);
      assert.equal(prepared.success, true);
      if (!prepared.success) continue;

      const { directions, turns } = prepared.value;
      assert.equal(turns.length, 1);
      assert.ok(turns[0]!.setback > 0);

      const disp = AutoMovieGeometryViewJointedPath.integrate(
        directions[0]!,
        turns[0]!,
        2 * turns[0]!.half,
      );
      assert.ok(disp[0] > 0 && disp[1] > 0 && Math.abs(disp[2]) <= 1e-12 * scale);

      const axis = AutoMovieGeometryViewJointedPath.create(
        centres[0]!,
        directions[0]!,
        [0, 0, 1],
        turns,
      );
      const startFrame = axis.at(0);
      assert.deepEqual(startFrame.origin, [0, 0, 0]);
      const midTurn = axis.at(turns[0]!.start + turns[0]!.half);
      assert.ok(midTurn.origin[0] > 0 && midTurn.origin[1] > 0);
      const jetMid = axis.jet?.(turns[0]!.start + turns[0]!.half) ?? null;
      assert.ok(jetMid !== null);
    }

    // Refusals: < 2 centres, coincident centres, opposite turn, negative half-length, overrun setback
    assert.equal(AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0]], []).success, false);
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0], [0, 0, 0]], []).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0], [0, 10, 0], [0, 0, 0]], [1]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare(
        [[0, 0, 0], [0, 10, 0], [10, 10, 0]],
        [-1],
      ).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0], [0, 10, 0], [10, 10, 0]], [20]).success,
      false,
    );
  });

  test("scales lookup cleanly over many turns, reuses turn displacement across at/jet, and preserves edit/undo parity", (): void => {
    for (const turnsCount of [16, 32]) {
      const centres: AutoMovieVector3Tuple[] = [[0, 0, 0]];
      let x: number = 0;
      let y: number = 0;
      for (let i: number = 0; i <= turnsCount; ++i) {
        if (i % 2 === 0) y += 20;
        else x += 20;
        centres.push([x, y, 0]);
      }
      const halves: number[] = Array.from({ length: turnsCount }, () => 3);
      let centreReads: number = 0;
      const observedCentres = new Proxy(centres, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++centreReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const prepared = AutoMovieGeometryViewJointedPath.prepare(observedCentres, halves);
      assert.equal(prepared.success, true);
      if (!prepared.success) continue;
      assert.ok(centreReads <= 4 * centres.length);

      let turnReads: number = 0;
      const observedTurns = new Proxy(prepared.value.turns, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++turnReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const axis = AutoMovieGeometryViewJointedPath.create(
        centres[0]!,
        prepared.value.directions[0]!,
        [0, 0, 1],
        observedTurns,
      );
      const readsAfterCreate: number = turnReads;

      // Repeated probes across interior turns never reread the input turns array.
      const midTurn = prepared.value.turns[turnsCount >> 1]!;
      const probeStation: number = midTurn.start + midTurn.half;
      const frame = axis.at(probeStation);
      const jet = axis.jet!(probeStation);
      assert.equal(turnReads, readsAfterCreate);
      assert.notEqual(jet, null);
      assert.deepEqual(jet!.value, frame);

      // Re-reading at the same partial turn station keeps bit-exact displacement parity across at() and jet().
      const partialStation: number = midTurn.start + 0.7 * midTurn.half;
      const firstPartial = axis.at(partialStation);
      const secondPartial = axis.at(partialStation);
      const partialJet = axis.jet!(partialStation);
      assert.equal(turnReads, readsAfterCreate);
      assert.deepEqual(secondPartial, firstPartial);
      assert.notEqual(partialJet, null);
      assert.deepEqual(partialJet!.value, firstPartial);

      // Each search step halves the candidate range. A place inside a turn is
      // integrated once, which takes the size of the turn's angle to choose the
      // end to read from and again to choose the panels. A straight run and the
      // turns before the place are not integrated.
      const steps = vi.spyOn(Math, "floor");
      const angles = vi.spyOn(Math, "abs");
      try {
        for (const [at, turning] of [
          [partialStation, true], [probeStation, true], [midTurn.start, false],
          [midTurn.start + 2 * midTurn.half + 1, false], [partialStation, true],
        ] as const)
          for (const reader of ["at", "jet"] as const) {
            steps.mockClear();
            angles.mockClear();
            if (reader === "at") axis.at(at);
            else axis.jet!(at);
            const integrations = angles.mock.calls.filter(([angle]) => angle === midTurn.angle).length;
            const searches = steps.mock.calls.length;
            assert.ok(turning ? integrations > 0 && integrations <= 2 : integrations === 0, `${integrations} at ${at}`);
            // A frame takes the sine and cosine of at most twenty points, of the
            // turn's middle and of its own rotation, two calls each, beside three
            // for the choices. Thirty points from the start would exceed it. A
            // jet also checks its derivatives for overflow.
            if (reader === "at")
              assert.ok(angles.mock.calls.length <= 2 * (20 + 1 + 1) + 3, `${angles.mock.calls.length} calls`);
            assert.ok(searches > 0 && searches <= Math.ceil(Math.log2(turnsCount)) + 1);
          }
      } finally {
        angles.mockRestore();
        steps.mockRestore();
      }

      // Edit-then-undo parity for prepare, create and integrate.
      const editedHalves: number[] = halves.map((h: number, i: number) =>
        i === (turnsCount >> 1) ? 4 : h,
      );
      const editedPrep = AutoMovieGeometryViewJointedPath.prepare(centres, editedHalves);
      const restoredPrep = AutoMovieGeometryViewJointedPath.prepare(centres, halves);
      assert.equal(editedPrep.success, true);
      assert.equal(restoredPrep.success, true);
      if (editedPrep.success && restoredPrep.success) {
        assert.notDeepEqual(editedPrep.value.turns[turnsCount >> 1], midTurn);
        assert.deepEqual(restoredPrep.value, prepared.value);
        const restoredAxis = AutoMovieGeometryViewJointedPath.create(
          centres[0]!,
          restoredPrep.value.directions[0]!,
          [0, 0, 1],
          restoredPrep.value.turns,
        );
        assert.deepEqual(restoredAxis.at(probeStation), frame);
        assert.deepEqual(restoredAxis.jet!(probeStation), jet);
        assert.deepEqual(
          AutoMovieGeometryViewJointedPath.integrate(
            restoredPrep.value.directions[0]!,
            restoredPrep.value.turns[0]!,
            restoredPrep.value.turns[0]!.half,
          ),
          AutoMovieGeometryViewJointedPath.integrate(
            prepared.value.directions[0]!,
            prepared.value.turns[0]!,
            prepared.value.turns[0]!.half,
          ),
        );
      }
    }
  });
});
