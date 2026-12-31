import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readKnot } from "../least-work/readKnot";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { withTimed } from "../test/trial/withTimed";
import { keepLed } from "./keepLed";
import { keepOpened } from "./keepOpened";

/** Two solved endpoints agree, but the keyed axis alone passes them with speed. */
function drive(ratio: number, both: boolean, slack: number, initial: number = 0) {
  const terms = [
    { coordinate: { of: "joint-1" }, factor: -ratio },
    { coordinate: { of: "joint-2" }, factor: 1 },
  ];
  const rig = drawChain("pair", [1, 2].map(() => ({ length: 1, freedom: { range: null } })), {
    couplings: [{
      type: "sum", id: "ratio", terms: ratio < 0 ? terms : terms.reverse(),
      range: { least: -slack, most: slack },
    }],
  });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "drive", end: atMoment("last"),
    bodies: [placeBody("pair", rig, {}, true)],
    statements: [momentAt("start", 0), momentAt("last", 1), {
      type: "keys", id: "wind", body: "pair", pace: { type: "keyed" },
      keys: ["start", "last"].map((id, i) => ({
        at: atMoment(id),
        values: [{ of: "joint-1", value: i * 360, rate: 360 },
          ...(both ? [{ of: "joint-2", value: i * 360 * ratio, rate: 0 }] : [])],
      })),
    }],
  });
  const curve = (...numbers: number[]): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.from(numbers),
  });
  const leader = curve(0, 360, 0, 0);
  const follower = curve(initial, 0, 1080 * ratio, -720 * ratio);
  const before: IAutoMovieResolvedPieces = {
    body: 0, interval: { start: 0, end: 1 }, holder: -1, place: null, attitude: null,
    coordinates: [leader, follower], still: Float64Array.of(0, initial),
  };
  const [after] = keepLed(timed, [before], () => assert.fail("no stops"));
  assert.equal(after!.coordinates[0], leader);
  assert.equal(before.coordinates[1], follower);
  return { follower, kept: after!.coordinates[1]! };
}

test.each([17 / 3, -2])("a keyed axis carries the only free term of a fixed sum at ratio %f", (ratio) => {
  const { kept } = drive(ratio, false, 0);
  for (const second of [0, 0.25, 0.5, 0.75, 1]) {
    const { value, rate } = readKnot(kept, second, second === 1 ? "left" : "right");
    assert.ok(Math.abs(value[0]! - second * 360 * ratio) < 1e-9, String(value[0]));
    assert.ok(Math.abs(rate[0]! - 360 * ratio) < 1e-9, String(rate[0]));
  }
});

test("a second keyed axis, a slack range and a different starting pose keep their own curves", () => {
  for (const { kept, follower } of [drive(2, true, 0), drive(2, false, 200), drive(2, false, 0, 3)])
    assert.equal(kept, follower);
});

test.each([5.95, -2])("a path stated as a rate drives its free gear before and after a correction at %f", (ratio) => {
  const rig = drawChain("pair", [1, 2].map(() => ({ length: 1, freedom: { range: null } })), {
    couplings: [{
      type: "sum", id: "gears", terms: [
        { coordinate: { of: "joint-2" }, factor: 1 },
        { coordinate: { of: "joint-1" }, factor: -ratio },
      ], range: { least: 0, most: 0 },
    }],
  });
  withTimed({
    ...TRIAL_SETTING, id: "drive", end: atMoment("last"),
    bodies: [placeBody("pair", rig, {}, true)],
    statements: [momentAt("start", 0), momentAt("last", 7), {
      type: "path", id: "wind", during: spanOf(atMoment("start"), atMoment("last")),
      pace: { type: "keyed" }, course: { type: "rate", coordinate: { body: "pair", of: "joint-1" }, rate: 2400 },
    }],
  }, (timed) => {
    const one = acceptStaged(layBase(timed)).stated[0]!;
    const leader = one.coordinates[0]!;
    const changed = { ...leader, coefficients: leader.coefficients.slice() };
    changed.coefficients[1]! += 6;
    const [corrected] = keepLed(timed, [{ ...one, coordinates: [changed, null] }], () => assert.fail("no stops"));
    for (const [pair, speed] of [[one, 2400], [corrected!, 2406]] as const) {
      const follower = pair.coordinates[1];
      assert.ok(follower);
      for (const t of [0, 0.5, 2, 7]) {
        const { value, rate } = readKnot(follower, t, t === 7 ? "left" : "right");
        assert.ok(Math.abs(value[0]! - ratio * speed * t) < 1e-8);
        assert.ok(Math.abs(rate[0]! - ratio * speed) < 1e-9);
      }
    }
  });
});

test("keepOpened skips table following when conservatively inside and clamps when crossing a moving stop", () => {
  const rows = Float64Array.of(0, -30, 30, 45, -20, 20, 90, -10, 10);
  let filterCalls: number = 0;
  const countedRows = new Proxy(rows, {
    get(target, prop) {
      if (prop === "filter") {
        return (...args: Parameters<Float64Array["filter"]>) => {
          ++filterCalls;
          return target.filter(...args);
        };
      }
      return Reflect.get(target, prop, target);
    },
  });
  const opening: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 90, 0, 0),
  };
  const insideFollower: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 5, 0, 0),
  };
  // Follower stays in [0, 5], strictly inside [-10, +10] across the entire opening sweep: 0 followTable calls.
  const kept = keepOpened(
    { coordinate: 0, rows: countedRows },
    1,
    { coordinates: [opening, insideFollower], still: Float64Array.of(0, 0), interval: { start: 0, end: 1 } },
    () => false,
    0.01,
    0.01,
  );
  assert.equal(kept, null);
  assert.equal(filterCalls, 0);

  // Negative control: follower rises to +25 while upper stop narrows to +10 -> must invoke only upper column (1 filter) and clamp.
  const breachingFollower: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 25, 0, 0),
  };
  const clamped = keepOpened(
    { coordinate: 0, rows: countedRows },
    1,
    { coordinates: [opening, breachingFollower], still: Float64Array.of(0, 0), interval: { start: 0, end: 1 } },
    () => false,
    0.01,
    0.01,
  );
  assert.ok(clamped !== null && !(clamped instanceof Float64Array));
  assert.equal(filterCalls, 1);
  const atEnd = readKnot(clamped, 1, "left");
  assert.ok(atEnd.value[0]! <= 10.02, `expected clamped <= 10.02 at end, got ${atEnd.value[0]}`);

  // Dual-side breach: prepares opening crossings once and clamps both lower and upper excursions bit-for-bit.
  const dualFollower: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(-25, 160, -110, 0),
  };
  const dualClamped = keepOpened(
    { coordinate: 0, rows },
    1,
    { coordinates: [opening, dualFollower], still: Float64Array.of(0, 0), interval: { start: 0, end: 1 } },
    () => false,
    0.01,
    0.01,
  );
  assert.ok(dualClamped !== null && !(dualClamped instanceof Float64Array));
  assert.ok(readKnot(dualClamped, 0.5, "right").value[0]! <= 20.02);
  assert.ok(readKnot(dualClamped, 1, "left").value[0]! <= 10.02);
});

test("keepLed reuses unchanged table followers across movement revisions and invalidates when a leader changes", () => {
  const rig = drawChain("arm", [1, 2, 3].map((i) => ({
    length: 1,
    freedom: { range: i === 1 ? { least: 0, most: 90 } : null },
  })), {
    couplings: [{
      type: "table",
      id: "follow-1-2",
      leader: { of: "joint-1" },
      follower: { of: "joint-2" },
      rows: [
        { leader: 0, follower: 0 },
        { leader: 30, follower: 15 },
        { leader: 90, follower: 60 },
      ],
    }],
  });
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "reuse-led",
    end: atMoment("last"),
    bodies: [placeBody("arm", rig, {}, true)],
    statements: [momentAt("start", 0), momentAt("last", 1)],
  });
  const leader1: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 90, 0, 0),
  };
  const otherA: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 10, 0, 0),
  };
  const otherB: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 20, 0, 0),
  };
  const leader1Edited: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 45, 0, 0),
  };
  const recorded = new Map<number, readonly import("../leg-solving/IMadeMovement").IMadeMovement.ILedJoints[]>();
  const basePiece: IAutoMovieResolvedPieces = {
    body: 0, interval: { start: 0, end: 1 }, holder: -1, place: null, attitude: null,
    coordinates: [leader1, null, otherA], still: Float64Array.of(0, 0, 0),
  };
  const [first] = keepLed(timed, [basePiece], () => assert.fail("no stops"), undefined, (b, r) => recorded.set(b, r));
  assert.ok(first!.coordinates[1] !== null);
  // Changing only unrelated joint-3 must reuse the exact follower curve reference for joint-2.
  const [reused] = keepLed(
    timed,
    [{ ...basePiece, coordinates: [leader1, null, otherB] }],
    () => assert.fail("no stops"),
    recorded,
  );
  assert.equal(reused!.coordinates[1], first!.coordinates[1]);
  // Changing leader joint-1 must recompute joint-2 and match a cold call bit-for-bit.
  const [updated] = keepLed(
    timed,
    [{ ...basePiece, coordinates: [leader1Edited, null, otherB] }],
    () => assert.fail("no stops"),
    recorded,
  );
  const [cold] = keepLed(
    timed,
    [{ ...basePiece, coordinates: [leader1Edited, null, otherB] }],
    () => assert.fail("no stops"),
  );
  assert.notEqual(updated!.coordinates[1], first!.coordinates[1]);
  assert.deepEqual(updated!.coordinates[1], cold!.coordinates[1]);
});

test("keepLed matches prior intervals in linear O(N) cursor steps across N and 2N intervals", () => {
  const rig = drawChain("arm", [1, 2, 3].map((i) => ({
    length: 1,
    freedom: { range: i === 1 ? { least: 0, most: 90 } : null },
  })), {
    couplings: [{
      type: "table",
      id: "follow-1-2",
      leader: { of: "joint-1" },
      follower: { of: "joint-2" },
      rows: [
        { leader: 0, follower: 0 },
        { leader: 30, follower: 15 },
        { leader: 90, follower: 60 },
      ],
    }],
  });
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "linear-led",
    end: atMoment("last"),
    bodies: [placeBody("arm", rig, {}, true)],
    statements: [momentAt("start", 0), momentAt("last", 64)],
  });
  const measure = (count: number): number => {
    const pieces: IAutoMovieResolvedPieces[] = Array.from({ length: count }, (_, i) => ({
      body: 0,
      interval: { start: i, end: i + 1 },
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [
        {
          kind: "scalar",
          width: 1,
          times: Float64Array.of(i, i + 1),
          coefficients: Float64Array.of(0, 90, 0, 0),
        },
        null,
        null,
      ],
      still: Float64Array.of(0, 0, 0),
    }));
    const recorded = new Map<number, readonly import("../leg-solving/IMadeMovement").IMadeMovement.ILedJoints[]>();
    const first = keepLed(timed, pieces, () => assert.fail("no stops"), undefined, (b, r) => recorded.set(b, r));
    const list = recorded.get(0)!;
    let elementReads = 0;
    const counted = new Proxy(list, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++elementReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const revised: readonly IAutoMovieResolvedPieces[] = pieces.map((piece, i): IAutoMovieResolvedPieces =>
      i === count - 1
        ? {
            ...piece,
            coordinates: [
              {
                kind: "scalar",
                width: 1,
                times: Float64Array.of(i, i + 1),
                coefficients: Float64Array.of(0, 45, 0, 0),
              },
              null,
              null,
            ],
          }
        : piece,
    );
    const second = keepLed(timed, revised, () => assert.fail("no stops"), new Map([[0, counted]]));
    const cold = keepLed(timed, revised, () => assert.fail("no stops"));
    for (let i = 0; i < count - 1; ++i)
      assert.equal(second[i]!.coordinates[1], first[i]!.coordinates[1]);
    assert.notEqual(second[count - 1]!.coordinates[1], first[count - 1]!.coordinates[1]);
    assert.deepEqual(second[count - 1]!.coordinates[1], cold[count - 1]!.coordinates[1]);
    return elementReads;
  };
  const readsN = measure(32);
  const reads2N = measure(64);
  // Ordered cursor visits each prior entry exactly once per matched interval (exact 2x scaling, not O(N^2)).
  assert.equal(readsN, 32, `expected 1 element read per interval, got ${readsN}`);
  assert.equal(reads2N, readsN * 2, `expected exact linear 2x scaling: ${readsN} -> ${reads2N}`);
});

test("keepOpened piece-local hull skips exact root isolation when global boxes overlap but every piece is strictly inside", async (): Promise<void> => {
  const { keepOpened } = await import("./keepOpened");
  const { isolateTableBorders } = await import("../least-work/isolateTableBorders");

  // Moving opener rises from 0 to 100 over 4 pieces; lower stop is x - 10, upper stop is x + 10.
  // Kept joint tracks x exactly (global kept [0, 100] overlaps global col1 [-10, 90] and col2 [10, 110]),
  // yet on every piece kept - col1 = +10 > near and kept - col2 = -10 < -near!
  const rows = Float64Array.of(
    0, -10, 10,
    25, 15, 35,
    50, 40, 60,
    75, 65, 85,
    100, 90, 110,
  );
  let filterCalls: number = 0;
  const countedRows = new Proxy(rows, {
    get(target, prop) {
      if (prop === "filter") {
        return (...args: Parameters<Float64Array["filter"]>) => {
          ++filterCalls;
          return target.filter(...args);
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const times = Float64Array.of(0, 1, 2, 3, 4);
  const openerCurve: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times,
    coefficients: Float64Array.of(
      0, 25, 0, 0,
      25, 25, 0, 0,
      50, 25, 0, 0,
      75, 25, 0, 0,
    ),
  };
  const safeKept: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times,
    coefficients: Float64Array.of(
      0, 25, 0, 0,
      25, 25, 0, 0,
      50, 25, 0, 0,
      75, 25, 0, 0,
    ),
  };
  const safe = keepOpened(
    { coordinate: 0, rows: countedRows },
    1,
    { coordinates: [openerCurve, safeKept], still: Float64Array.of(0, 0), interval: { start: 0, end: 4 } },
    () => false,
    0.5,
    0.05,
  );
  assert.equal(safe, null);
  assert.equal(filterCalls, 0, `expected 0 followTable calls on piece-locally safe curves, got ${filterCalls}`);

  // Positive control: kept breaches upper stop on piece 2 (reaches 95 when opener is at 50..75).
  const breachingKept: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times,
    coefficients: Float64Array.of(
      0, 25, 0, 0,
      25, 25, 0, 0,
      50, 45, 0, 0,
      95, 5, 0, 0,
    ),
  };
  const clamped = keepOpened(
    { coordinate: 0, rows: countedRows },
    1,
    { coordinates: [openerCurve, breachingKept], still: Float64Array.of(0, 0), interval: { start: 0, end: 4 } },
    () => false,
    0.5,
    0.05,
  );
  assert.ok(clamped !== null && !(clamped instanceof Float64Array));
  assert.equal(filterCalls, 1, `expected exactly 1 followTable call (upper stop only), got ${filterCalls}`);

  // Closed-form cubic range pruning in isolateTableBorders: cubic p(t) = 3t - 6t^2 + 3t^3 on [0, 1]
  // has Bezier control points [0, 1, 0, 0] (hull max = 1.0) while true max at t = 1/3 is 4/9 (~0.4444).
  // A table row at 0.7 lies inside the Bezier hull [0, 1] yet strictly above the true range -> early EMPTY_BORDERS!
  const cubicCoeffs = Float64Array.of(0, 3, -6, 3);
  const borders = isolateTableBorders(
    cubicCoeffs,
    1,
    Float64Array.of(0, 0, 0.7, 1, 1.5, 2),
    2,
  );
  assert.deepEqual(borders, []);
  // Positive control: a row at 0.3 lies inside the true cubic range [0, 4/9] and isolates 2 crossings.
  const hitBorders = isolateTableBorders(
    cubicCoeffs,
    1,
    Float64Array.of(0, 0, 0.3, 1, 1.5, 2),
    2,
  );
  assert.equal(hitBorders.length, 2);
});
