import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve, IAutoMovieStaging, IAutoMovieStagingAddition, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { assertKnotSides, readBodySide } from "../test/trial/curveSides";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { finishMovement } from "./finishMovement";
import { playMovement } from "./playMovement";
import { resumeMovement } from "./resumeMovement";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};
const at = (piece: IAutoMovieResolvedPieces, i: number, second: number, side: "left" | "right"): number[] => {
  const curve = piece.coordinates[i];
  if (!curve) return [piece.still[i]!, 0];
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate, 0);
  return [value[0]!, rate[0]!];
};
const stage = (second: number, add: boolean): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "limit", end: atMoment("end"),
  bodies: [placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("stop", second), momentAt("end", 4),
    ...add ? [{
      type: "addition" as const, id: "offset", during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
      law: { type: "keys" as const, curve: { keys: [{ at: atMoment("begin"), value: 10 }, { at: atMoment("end"), value: 10 }] } },
      on: [{ type: "coordinate" as const, coordinate: { body: "arm", of: "h0", axis: "turn" }, factor: 1 }],
    }] : [],
  ],
});


/** Two opposite turns, each peaking at the stated number of degrees at 2 s. The stops are at ±170°. */
function check(second: number, peak: number, add: boolean): void {
  withTimed(stage(second, add), (timed: ITimed): void => {
    const laid = valueOf(layBase(timed));
    const curve = (speed: number): IAutoMovieStagedCurve => ({
      kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, speed, -speed / 4, 0),
    });
    const correction: IAutoMovieResolvedPieces = {
      ...laid.stated[0]!, place: null, attitude: null, coordinates: [curve(peak), curve(-peak)],
    };
    const prior: IMovement = valueOf(playMovement(timed, { ...laid, led: [], corrections: [correction], masses: [] }));
    const bodies = new Set([0]);
    const finished: IMovement = finishMovement(prior, bodies, second);
    const begin: number = timed.schedule.seconds.indexOf(second);
    const after: IMovement = valueOf(resumeMovement({ ...timed, begin }, laid, { bodies, finished, loose: [] }));
    const front = finished.pieces.at(-1)!;
    const incoming = after.pieces.find(({ interval }) => interval.start < second && second <= interval.end)!;
    const behind = after.pieces.find(({ interval }) => interval.start <= second && second < interval.end)!;
    for (const i of [0, 1]) {
      const expected = at(front, i, second, "left");
      assert.deepEqual(expected, at(prior.pieces[0]!, i, second, "left"));
      assert.deepEqual(at(incoming, i, second, "left"), expected);
      assert.deepEqual(at(behind, i, second, "right"), expected);
      if (second === 2 && peak === 200) assert.deepEqual(expected, [i === 0 ? 170 : -170, 0]);
      if (second === 3 && peak === 200 && !add) assert.deepEqual(expected, i === 0 ? [135, -77.5] : [-135, 77.5]);
      const end = at(behind, i, 4, "left");
      // The final evaluation of a cubic has roundoff at the scale of its coefficients.
      const roundoff: number = 16 * Number.EPSILON * peak;
      assert.ok(Math.abs(end[0]! - (add && i === 0 ? 10 : 0)) <= roundoff);
      assert.ok(Math.abs(end[1]!) <= roundoff);
    }
    assert.deepEqual(timed.told, []);
  });
}

describe("A resumed correction at a range stop", (): void => {
  test("both axes keep the played value and rate on either side of the stop", (): void => {
    for (const second of [1, 2, 2.5, 3, 3.25, 3.5]) check(second, 200, false);
  });
  test("an unconstrained correction still runs out once", (): void => {
    for (const second of [1, 2, 2.5, 3, 3.25, 3.5]) check(second, 100, false);
  });
  test("an addition underneath the stopped curve is counted once", (): void => {
    for (const second of [1, 2, 3]) check(second, 200, true);
  });
});

test("a stopped addition hands over its played angles and rates independently of frame order", (): void => {
  checkStopped("row", ["a", "b"], [12, 8], false);
  checkStopped("pivot", ["h0", "h1", "h2"], [-24, 0, 4], true);
});

describe("A lock across a resume", (): void => {
  for (const [from, to, resume] of [
    [1, 3, 1],
    [1, 3, 2.5],
    [1, 3, 3],
    [2, 3, 2],
    [1, 2, 2],
  ] as const) {
    test(`holds the finished value and leaves from rest for lock ${from}-${to} s resumed at ${resume} s`, (): void => {
      const staging: IAutoMovieStaging = {
        ...TRIAL_SETTING, id: "jams", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 1, 0), {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("lockFrom", from), momentAt("lockTo", to),
          momentAt("resume", resume), momentAt("end", 4),
          baseOf("goes", "arm", spanOf(atMoment("begin"), atMoment("end")), [
            { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }] },
            { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 40 }] },
          ]),
          {
            type: "lock", id: "jams", during: spanOf(atMoment("lockFrom"), atMoment("lockTo")),
            coordinates: [{ body: "arm", of: "h0", axis: "turn" }],
          },
        ],
      };
      withTimed(staging, (timed: ITimed): void => {
        const laid = valueOf(layBase(timed));
        const prior: IMovement = valueOf(playMovement(timed, { ...laid, led: [], corrections: [], masses: [] }));
        const bodies = new Set([0]);
        const finished: IMovement = finishMovement(prior, bodies, resume);
        const after: IMovement = valueOf(resumeMovement(
          { ...timed, begin: timed.schedule.seconds.indexOf(resume) },
          laid,
          { bodies, finished, loose: [] },
        ));
        const pieces = after.pieces;
        const side = (second: number, direction: "left" | "right") =>
          readBodySide({
            pieces, staging: timed.staging, passes: timed.passes, body: 0, second, side: direction,
          }).coordinates[0]!;
        const locked = side(from, "right").values[0]!;
        near(side(from, "left").values[0]!, locked, 1e-9, "the value at the lock begin");
        assert.ok(Math.abs(side(from, "left").rates[0]!) > 0, "the coordinate was moving before the lock");
        near(side(from, "right").rates[0]!, 0, 1e-9, "the locked rate at its begin");
        near(side(resume, "left").values[0]!, locked, 1e-9, "the locked value before the resume");
        near(side(resume, "right").values[0]!, locked, 1e-9, "the locked value after the resume");
        if (resume > from && resume < to) {
          near(side(resume, "left").rates[0]!, 0, 1e-9, "the locked rate before the resume");
          near(side(resume, "right").rates[0]!, 0, 1e-9, "the locked rate after the resume");
        }
        near(side(to, "left").values[0]!, locked, 1e-9, "the value at the lock end");
        near(side(to, "right").values[0]!, locked, 1e-9, "the value leaving the lock");
        near(side(to, "left").rates[0]!, 0, 1e-9, "the rate just before the lock ends");
        near(side(to, "right").rates[0]!, 0, 1e-9, "the rate leaving the lock");
        near(side(4, "left").values[0]!, 40, 1e-6, "the base target behind the lock");
        assertKnotSides({
          pieces, staging: timed.staging, passes: timed.passes, body: 0,
          seconds: [0.5, from, resume, to, 3.5],
          allowRateJumpAt: [from, to],
        });
        assert.deepEqual(timed.told, []);
      });
    });
  }
});

/** Compare each side of two cuts with a full uncut reference on unlike chains. */
function checkStopped(id: string, names: string[], amplitudes: number[], bent: boolean): void {
  const axes: IAutoMovieStagingAddition["on"] = names.flatMap((of, i): IAutoMovieStagingAddition["on"] => amplitudes[i] === 0 ? [] : [{
    type: "coordinate", coordinate: { body: id, of, axis: "turn" }, factor: amplitudes[i]!,
  }]);
  const tip: IAutoMovieStagingAddition["on"][number] = {
    type: "frame", frame: onBody("arm", "tip"), in: onBody(id, bent ? "tip" : "bLink"), move: { x: 0, y: 0.02, z: 0 },
  };
  const differences: unknown[] = [];
  for (const on of [axes, [...axes, tip], [tip, ...axes]])
    for (const second of [1, 2]) {
      const addition: IAutoMovieStagingAddition = {
        type: "addition", id: "lifts", during: spanOf(atMoment("begin"), atMoment("end")), on, ramp: 0.2,
        law: { type: "keys", curve: { keys: [
          { at: atMoment("begin"), value: 0 }, { at: atMoment("half"), value: 1 }, { at: atMoment("end"), value: 0 },
        ] } },
      };
      const stageOf = (cut: boolean): IAutoMovieStaging => ({
        ...TRIAL_SETTING, id: "mixed", end: atMoment("end"),
        bodies: [
          placeBody("arm", createReachRig("arm", ["x", "x", "x"], 0.5, 30), {}, true),
          placeBody(id, bent ? createReachRig(id, ["x", "y", "x"], 1, 0) : createRowRig(id, names), {}, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4), momentAt("stop", second),
          cut ? { type: "group", id: "short", until: atMoment("stop"), statements: [addition] } : addition,
        ],
      });
      const prior = withTimed(stageOf(false), (timed) => valueOf(playMovement(timed, {
        ...valueOf(layBase(timed)), led: [], corrections: [], masses: [],
      })));
      withTimed(stageOf(true), (timed) => {
        const bodies = new Set([0, 1]);
        const finished = finishMovement(prior, bodies, second);
        const begin = timed.schedule.seconds.indexOf(second);
        const after = valueOf(resumeMovement({ ...timed, begin }, valueOf(layBase(timed)), { bodies, finished, loose: [] }));
        const row = prior.pieces.find((one) => one.body === 1)!;
        const left = after.pieces.find((one) => one.body === 1 && one.interval.end === second)!;
        const right = after.pieces.find((one) => one.body === 1 && one.interval.start === second)!;
        for (const [i, amplitude] of amplitudes.entries()) {
          const expected = at(row, i, second, "left");
          assert.deepEqual(at(left, i, second, "left"), expected);
          const resumed = at(right, i, second, "right");
          const end = at(right, i, 4, "left");
          const roundoff = 16 * Number.EPSILON * Math.abs(amplitude);
          assert.ok(Math.abs(expected[0]! - amplitude * second / 2) <= roundoff);
          assert.ok(Math.abs(expected[1]! - amplitude * (second === 1 ? 0.75 : 0)) <= roundoff);
          assert.ok(end.every((value) => Math.abs(value) <= roundoff));
          // With no later read before the end, a peak cut eases from the full
          // amplitude to zero in two seconds. Its middle slope is -1.5 A / 2.
          if (second === 2) {
            const middle = at(right, i, 3, "right");
            assert.ok(Math.abs(middle[0]! - amplitude / 2) <= roundoff);
            assert.ok(Math.abs(middle[1]! + 0.75 * amplitude) <= roundoff);
          }
          if (resumed.some((value, j) => Math.abs(value - expected[j]!) > roundoff))
            differences.push({ targets: on.map(({ type }) => type), second, i, expected, resumed });
        }
        assert.deepEqual(timed.told, []);
      });
    }
  assert.deepEqual(differences, []);
}
