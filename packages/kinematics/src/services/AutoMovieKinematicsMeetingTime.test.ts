import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { missStaged } from "../internal/test/missStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMeetingTime } from "./AutoMovieKinematicsMeetingTime";

type IAnswer = ReturnType<typeof AutoMovieKinematicsMeetingTime.find>;

/** Random targets that are compared with a scan of all seconds. */
const TARGETS = 300;

/** Readings of a scan in one second. */
const SCAN = 1000;

/** Seconds between two readings of the search, a quarter of a picture of a film at 60 a second. */
const STEP = 1 / 240;

/** Read a target from its curve. Who goes there arrives with the given speed. */
const reading = (curve: IAutoMovieStagedCurve, recedes: number = 0): AutoMovieKinematicsMeetingTime.IReadTarget => (second) => {
  const place = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", place);
  return { success: true, value: { at: { x: place[0], y: place[1], z: place[2] }, recedes } };
};

describe("The first meeting with a moving target", (): void => {
  const goer: AutoMovieKinematicsMeetingTime.IGoer = {
    leaves: 0, at: { x: 0, y: 0, z: 0 }, start: 2, speed: 2, acceleration: 1000, braking: 1000, detour: 1, wants: null,
  };
  const find = (from: number, speed: number, wants: AutoMovieKinematicsMeetingTime.IGoer["wants"] = null): IAnswer =>
    AutoMovieKinematicsMeetingTime.find({
      target: reading({ kind: "place", width: 3, times: Float64Array.of(0, 20), coefficients: Float64Array.of(from, speed, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) }, 2),
      goers: [{ ...goer, wants }], interval: { start: 0, end: 20 }, step: STEP, tolerance: 1e-4,
    });

  test("the distance and both speeds give the second", (): void => {
    for (const [from, speed, second] of [[4, 0, 2], [6, -1, 2], [3, 1, 3]] as const) {
      const meeting = acceptStaged(find(from, speed));
      assert.ok(Math.abs(meeting.second - second) < 1e-3);
      assert.ok(Math.abs(meeting.at.x - (from + speed * second)) < 1e-2);
    }
  });

  test("one that wants more time meets it later", (): void => {
    // It wants 2 seconds for each metre, and the target comes nearer by 1 metre a second.
    const meeting = acceptStaged(find(6, -1, { distance: 1, seconds: 2, power: 1 }));
    assert.ok(Math.abs(meeting.second - 4) < 1e-3);
  });

  test("a target that is faster is never reached, and the distance is told", (): void => {
    const [error] = refuseStaged(find(5, 3));
    assert.equal(error?.kind, "missed");
    // It flees from the begin on, so the 5 m of the begin are the least that is left.
    assert.ok(Math.abs(Number(error.value) - 5) < 1e-4);
    assert.ok(error.reason.includes("5 m") && error.reason.includes("2 m/s"));
    assert.deepEqual(missStaged(find(5, 3)).value, { second: 0, at: { x: 5, y: 0, z: 0 } });
  });

  /** A target with an even speed, metres and metres per second in x and y, at which one arrives with a speed. */
  const even = (x: number, y: number, along: number, across: number, recedes: number = 0): AutoMovieKinematicsMeetingTime.IReadTarget =>
    reading({ kind: "place", width: 3, times: Float64Array.of(0, 20), coefficients: Float64Array.of(x, along, 0, 0, y, across, 0, 0, 0, 0, 0, 0) }, recedes);
  /** One that starts from rest. Only what is stated bounds it. */
  const plain = (own: Partial<AutoMovieKinematicsMeetingTime.IGoer>): AutoMovieKinematicsMeetingTime.IGoer =>
    ({ leaves: 0, at: { x: 0, y: 0, z: 0 }, start: 0, speed: null, acceleration: null, braking: null, detour: 1, wants: null, ...own });
  const meet = (target: AutoMovieKinematicsMeetingTime.IReadTarget, goers: readonly AutoMovieKinematicsMeetingTime.IGoer[], start = 0, tolerance = 1e-4): IAnswer =>
    AutoMovieKinematicsMeetingTime.find({ target, goers, interval: { start, end: 20 }, step: STEP, tolerance });
  const at = (second: number, target: AutoMovieKinematicsMeetingTime.IReadTarget, ...goers: readonly AutoMovieKinematicsMeetingTime.IGoer[]): void => {
    const found = acceptStaged(meet(target, goers)).second;
    assert.ok(Math.abs(found - second) < 1e-4, `${found} for ${second}`);
  };

  test("behind, across and against the limits of its speed", (): void => {
    at(5, even(20, 0, 2, 0, 6), plain({ start: 6, speed: 6 }));
    at(2 / Math.sqrt(0.75), even(0, 2, 0.5, 0), plain({ speed: 1 }));
    at((0.4 + Math.sqrt(20.16)) / 20, even(0.5, 0, 0.4, 0), plain({ acceleration: 40, braking: 40 }));
    // The target 0.1 m/s faster changes the second by the same formula, and nothing else is stated anew.
    at((0.5 + Math.sqrt(20.25)) / 20, even(0.5, 0, 0.5, 0), plain({ acceleration: 40, braking: 40 }));
    // From rest to 2 m/s at the contact takes 1 s and just the 1 m that there is.
    at(1, even(1, 0, 0, 0, 2), plain({ acceleration: 2, braking: 2 }));
    at(1.5, even(1, 0, 0, 0), plain({ speed: 1, detour: 1.5 }));
  });

  test("a wish counts when the limits allow it", (): void => {
    const quick = { acceleration: 45, braking: 45 };
    at(1, even(1, 0, 0, 0), plain({ ...quick, wants: { distance: 1, seconds: 1, power: 0.25 } }));
    at(1.5, even(1, 0, 0, 0), plain({ ...quick, wants: { distance: 5, seconds: 1.5, power: 0 } }));
    at(2 / Math.sqrt(45), even(1, 0, 0, 0), plain({ ...quick, wants: { distance: 1, seconds: 0.1, power: 1 } }));
  });

  test("two that go to each other share the way between them", (): void => {
    const [slow, fast] = [plain({ speed: 1 }), plain({ speed: 2 })];
    at(1, even(3, 0, 0, 0), slow, fast);
    at(4 / 3, even(3, 0, 0, 0), slow, { ...fast, leaves: 0.5 });
    at(4 / 3, even(3, 0, 0, 0), { ...fast, leaves: 0.5 }, slow);
    // Before the second leaves, the first has covered the way alone, though the second needs time to get its speed.
    at(0.4, even(0.4, 0, 0, 0, 1), slow, plain({ leaves: 0.5, acceleration: 1, braking: 1 }));
  });

  test("where the target cannot be read there is no meeting, and the reader tells why", (): void => {
    const known = even(6, 0, 0, 0);
    const lost = refuseStaged(meet(even(1, 0, 0, 0), [plain({ speed: 1, leaves: 21 })]))[0]!;
    const answer = missStaged(meet((second) => (second < 1 ? known(second) : { success: false, value: null, errors: [lost] }), [plain({ speed: 1 })]));
    assert.deepEqual([answer.value, answer.errors], [null, [lost]]);
  });

  test("a meeting does not count before the interval, and one without any limit is met at once", (): void => {
    assert.ok(Math.abs(acceptStaged(meet(even(1, 0, 0, 0), [plain({ speed: 1 })], 3)).second - 3) < 1e-3);
    const free = meet(even(1, 0, 0, 0), [plain({ leaves: 2 })]);
    assert.deepEqual(refuseStaged(free).map(({ kind }) => kind), ["missing"]);
    assert.deepEqual(missStaged(free).value, { second: 2, at: { x: 1, y: 0, z: 0 } });
    const late = meet(even(1, 0, 0, 0), [plain({ speed: 1, leaves: 21 })]);
    const [missed] = refuseStaged(late);
    assert.equal(missed.kind, "missed");
    assert.ok(missed.reason.includes("21 s"));
    assert.deepEqual(missStaged(late).value, { second: 20, at: { x: 1, y: 0, z: 0 } });
  });

  test("lengths a thousand times larger give the same seconds", (): void => {
    const large = acceptStaged(meet(even(500, 0, 400, 0), [plain({ acceleration: 40000, braking: 40000 })])).second;
    assert.ok(Math.abs(large - (0.4 + Math.sqrt(20.16)) / 20) < 1e-4);
  });

  test("a scan of all seconds finds no earlier meeting that lasts a step with a target that turns", (): void => {
    let state = 7;
    const draw = (from: number, to: number): number => {
      state = (Math.imul(state, 48271) >>> 0) % 2147483647;
      return from + ((to - from) * state) / 2147483647;
    };
    let [met, never] = [0, 0];
    for (let index = 0; index < TARGETS; ++index) {
      // Places and speeds at whole seconds, joined by cubics.
      const knots = Array.from({ length: 5 }, () => [draw(0.2, 4), draw(-2, 2), draw(-3, 3), draw(-3, 3)]);
      const coefficients = knots.slice(1).flatMap((next, piece) => {
        const axis = (place: number, rate: number): number[] => {
          const [p, v, q, w] = [knots[piece][place], knots[piece][rate], next[place], next[rate]];
          return [p, v, 3 * (q - p) - 2 * v - w, 2 * (p - q) + v + w];
        };
        return [...axis(0, 2), ...axis(1, 3), 0, 0, 0, 0];
      });
      const target: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 1, 2, 3, 4), coefficients: Float64Array.from(coefficients) };
      const [speed, change, leaves] = [draw(0.3, 2), draw(2, 20), draw(0, 0.5)];
      const answer = AutoMovieKinematicsMeetingTime.find({
        target: reading(target), goers: [plain({ speed, acceleration: change, braking: change, leaves })], interval: { start: 0, end: 4 }, step: 1 / SCAN, tolerance: 1e-3,
      });
      // From rest to rest: a triangle of speed, or one with its top cut at the greatest speed.
      const cover = (time: number): number => time < (2 * speed) / change ? (change * time ** 2) / 4 : speed * time - speed ** 2 / change;
      const left = (second: number): number => {
        const piece = Math.min(3, Math.floor(second));
        const value = (offset: number): number => {
          const [a, b, c, d] = coefficients.slice(12 * piece + offset, 12 * piece + offset + 4);
          const u = second - piece;
          return a + u * (b + u * (c + u * d));
        };
        return Math.hypot(value(0), value(4)) - cover(Math.max(0, second - leaves));
      };
      let first = Infinity;
      // Between two readings of the scan without a gap lies one of the search.
      for (let step = Math.ceil(leaves * SCAN); step < 4 * SCAN && first === Infinity; ++step)
        if (left(step / SCAN) <= 0 && left((step + 1) / SCAN) <= 0) first = step / SCAN;
      if (answer.success) {
        ++met;
        assert.ok(answer.value.second <= first + 1e-3, `${index}`);
        // At the greatest speeds of both, a tolerance closes less than this.
        assert.ok(left(answer.value.second) < 0.02, `${index}`);
      } else {
        ++never;
        assert.equal(first, Infinity, `${index}`);
        // What is told is what is left at the second of the answer.
        const { value, errors } = missStaged(answer);
        assert.ok(value !== null);
        assert.ok(Math.abs(left(value.second) - Number(errors[0].value)) < 1e-4, `${index}`);
      }
    }
    assert.ok(met > TARGETS / 4 && never > 0);
  });
});
