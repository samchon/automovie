import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { holdLocks } from "../joint-keeping/holdLocks";
import { layBase } from "../root-carrying/layBase";
import { stretchPhases } from "../schedule-setting/stretchPhases";
import { cutSpans } from "../span-correcting/cutSpans";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import { checkMovement } from "./checkMovement";

// The correction 3t² - 2t³ has acceleration 6 at the start. Two quadratics
// 2t² and 1 - 2(1-t)² meet the same rests in one second at acceleration 4.
// At 1/8 s the correction has reached 11/256. If that value is required,
// the mean with decreasing weight gives a necessary acceleration of 5.5.
for (const mark of ["whole", "split", "other", "asked", "fast", "unrelated grip", "unrelated release"] as const)
  test(`the time needed by a correction follows the stated poses (${mark})`, (): void => {
    const arm = createReachRig("arm", ["x", "y"], 1, 0);
    const rig: IAutoMovieRig = {
      ...arm,
      joints: arm.joints!.map((one) => {
        assert.equal(one.motion.type, "axes");
        return { ...one, motion: { ...one.motion, axes: one.motion.axes.map((axis) => ({ ...axis, speed: 2, acceleration: 5 })) } };
      }),
    };
    const goal = (of: string, at: string, value: number) => goalOnValue({
      id: `want-${at}`, at: atMoment(at), body: "arm", of, axis: "turn", value, spread: 0,
    });
    const fast = mark === "fast";
    const separate = mark === "unrelated grip" || mark === "unrelated release";
    withTimed({
      ...TRIAL_SETTING, id: "correction", end: atMoment("end"),
      bodies: [
        placeBody("arm", rig, {}, true),
        ...(separate ? [
          placeGround(),
          placeBody("press", createReachRig("press", ["y"], 2, 0), {
            place: { position: { x: 0, y: 0, z: -2 }, rotation: turnBy("z", 180) },
          }, true),
        ] : []),
      ],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...(separate ? [
          momentAt("contact", 1 / 8),
          meetAt("bearing", mark === "unrelated grip"
            ? spanOf(atMoment("contact"), atMoment("end"))
            : spanOf(atMoment("start"), atMoment("contact")),
          onBody("ground", "floor"), onBody("press", "tip")),
        ] : []),
        ...(mark === "asked" || mark === "other" ? [
          momentAt("inside", 1 / 8),
          mark === "asked" ? goal("h0", "inside", 11 / 256) : goal("h1", "inside", 0),
        ] : []),
        goal("h0", "end", fast ? 3 : 1),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1,
        times: mark === "whole" ? Float64Array.of(0, 1) : Float64Array.of(0, 1 / 8, 1),
        coefficients: fast ? Float64Array.of(0, 3, 0, 0, 3 / 8, 3, 0, 0)
          : mark === "whole" ? Float64Array.of(0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve, null] };
      const movement: IMovement = {
        ...base, pieces: [piece, ...base.pieces.slice(1)], led: [], masses: [],
        corrections: [{ ...piece, place: null, attitude: null }],
      };
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const measured = checked.violations.filter(({ of }) => of.type === "limit" && of.field === (fast ? "speed" : "acceleration"));
      assert.equal(Math.max(...measured.map(({ remains }) => remains.value)), 1, "keep the actual violation");
      const retimed = timing.violations.filter(({ of }) => of.type === "limit" && of.field === (fast ? "speed" : "acceleration"));
      assert.deepEqual(retimed.map(({ remains }) => remains), measured.map(({ remains }) => remains));
      const asked = stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time);
      if (fast) assert.deepEqual(asked.map(({ bound }) => bound.least), [1.5]);
      else if (mark === "asked") assert.deepEqual(asked.map(({ bound }) => bound.least), [Math.sqrt(5.5 / 5) / 8]);
      else assert.deepEqual(asked, []);

      // The refinement decision comes first. A knot used only to draw the
      // curve must leave the violation open to a different joint path.
      const first = measured[0]!;
      const index = checked.violations.indexOf(first);
      const selected = timed.steps.flatMap((_, step) => cutSpans(timed, step, checked))
        .some(({ violations }) => violations.includes(index));
      assert.deepEqual(
        { selected, needsTime: (first.certain ?? 0) > 0 },
        { selected: !fast && mark !== "asked", needsTime: fast || mark === "asked" },
        `first violation at ${first.worst} with bound excess ${first.certain}`,
      );
    });
  });

// Two constant accelerations of magnitude 4 reach 1/32 at 1/8 s, then
// finish at rest at 1 s. The interval [1/32, 14/256] permits this motion.
// A pin at 11/256 does not, irrespective of the way the drawing was split.
for (const split of ["one correction", "two corrections", "an approach"] as const)
  for (const target of ["none", "range", "pin"] as const)
    test(`a timing bound needs a forced value across ${split} (${target})`, (): void => {
      const row = createRowRig("axle", ["hinge"], { speed: 2, acceleration: 5 });
      const goal = (at: string, value: number, spread: number) => goalOnValue({
        id: `goal-${at}`, at: atMoment(at), body: "axle", of: "hinge", axis: "turn", value, spread,
      });
      withTimed({
        ...TRIAL_SETTING, id: "closing", end: atMoment("end"),
        bodies: [placeBody("axle", row, {}, true)],
        statements: [
          momentAt("start", 0), momentAt("edge", 1 / 8), momentAt("end", 1),
          ...(target === "none" ? [] : [goal("edge", 11 / 256, target === "pin" ? 0 : 3 / 256)]),
          goal("end", 1, 0),
        ],
      }, (timed) => {
        const base = acceptStaged(layBase(timed));
        const times = Float64Array.of(0, 1 / 8, 1);
        const coefficients = Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2);
        const section = (from: number, to: number) => ({
          ...base.pieces[0]!, interval: { start: times[from]!, end: times[to]! },
          place: null, attitude: null,
          coordinates: [{
            kind: "scalar" as const, width: 1 as const, times: times.slice(from, to + 1), coefficients: coefficients.slice(4 * from, 4 * to),
          }],
        });
        const whole = section(0, 2);
        const movement: IMovement = {
          ...base, led: [], masses: [],
          pieces: [{ ...base.pieces[0]!, coordinates: whole.coordinates }],
          ...(split === "an approach" ? { stated: [{ ...base.stated[0]!, coordinates: whole.coordinates }] } : {}),
          corrections: split === "an approach" ? [] : split === "one correction" ? [whole] : [section(0, 1), section(1, 2)],
        };
        const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
        const limits = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
        assert.deepEqual(checked.violations.filter(({ of }) => of.type === "limit").map(({ remains }) => remains.value), [1, -1]);
        assert.deepEqual(stretchPhases(timed, limits, TRIAL_SETTING.tolerance.time).map(({ bound }) => bound.least),
          target === "pin" ? [Math.sqrt(5.5 / 5) / 8] : [], JSON.stringify(limits));
      });
    });

// The cubic travels 64 degrees from rest to rest, peaking at 96 deg/s.
// A trapezoid reaching 80 deg/s in 0.2 s and braking for the final 0.2 s
// reaches 12 and 52 degrees at the quarter marks. Fixing 10 and 54
// instead forces 44 degrees of travel in the middle half-second.
for (const direction of [-1, 1])
  for (const mark of ["free", "range", "pin"] as const)
    test(`a speed bound follows the required travel between quarter marks (${direction}, ${mark})`, (): void => {
      const rig = createRowRig("table", ["swivel"], { speed: 80 });
      const goal = (at: string, value: number, spread: number) => goalOnValue({
        id: `goal-${at}`, at: atMoment(at), body: "table", of: "swivel", axis: "turn", value: value * direction, spread,
      });
      const spread = mark === "range" ? 2 : 0;
      withTimed({
        ...TRIAL_SETTING, id: "sweep", end: atMoment("end"), bodies: [placeBody("table", rig, {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("early", 0.25), momentAt("late", 0.75), momentAt("end", 1),
          ...(mark === "free" ? [] : [goal("early", 10, spread), goal("late", 54, spread)]),
          goal("end", 64, 0),
        ],
      }, (timed) => {
        const base = acceptStaged(layBase(timed));
        const curve: IAutoMovieStagedCurve = {
          kind: "scalar", width: 1, times: Float64Array.of(0, 0.25, 0.75, 1),
          coefficients: Float64Array.from([0, 0, 192, -128, 10, 72, 96, -128, 54, 72, -96, -128], (v) => direction * v),
        };
        const piece = { ...base.pieces[0]!, coordinates: [curve] };
        const movement: IMovement = {
          ...base, led: [], masses: [], pieces: [piece], corrections: [{ ...piece, place: null, attitude: null }],
        };
        const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
        const measured = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "speed");
        assert.equal(measured.length, 1);
        near(measured[0]!.remains.value, direction * 16, 0, "signed excess at the peak");
        const asked = stretchPhases(timed, timing.violations, TRIAL_SETTING.tolerance.time);
        assert.equal(asked.length, mark === "pin" ? 1 : 0);
        if (mark === "pin") {
          const { from, to, least } = asked[0]!.bound;
          assert.equal(timed.schedule.seconds[from], 0.25);
          assert.equal(timed.schedule.seconds[to], 0.75);
          near(least, 0.55, TRIAL_SETTING.tolerance.time, "44 degrees at 80 degrees per second");
        }
      });
    });

// At the far end the same cubic is 11/256 short of its rest value.
// A held position through 7/8, in contrast, leaves just 1/8 for that distance.
for (const mark of ["synthetic knot", "a true hold"] as const)
  test(`the final interval follows ${mark} on a single hinge`, (): void => {
    const held: boolean = mark === "a true hold";
    const row = createRowRig("gate", ["pin"], { speed: 2, acceleration: 5 });
    const goal = (id: string, value: number) => goalOnValue({
      id, at: atMoment("end"), body: "gate", of: "pin", axis: "turn", value, spread: 0,
    });
    withTimed({
      ...TRIAL_SETTING, id: "closing", end: atMoment("end"),
      bodies: [placeBody("gate", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...(held ? [
          momentAt("release", 7 / 8),
          { ...goal("stay", 0), when: spanOf(atMoment("start"), atMoment("release")) },
        ] : []),
        goal("finish", held ? 11 / 256 : 1),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 7 / 8, 1),
        coefficients: held
          ? Float64Array.of(0, 0, 0, 0, 0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 245 / 256, 21 / 32, -9 / 4, -2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve] };
      const movement: IMovement = {
        ...base, pieces: [piece], led: [], masses: [], corrections: [{ ...piece, place: null, attitude: null }],
      };
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const limits = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const last = limits.at(-1)!;
      // The same magnitude is missed on opposite sides of the acceleration band.
      assert.equal(last.remains.value, held ? 1 : -1);
      const adjusted = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const asked = stretchPhases(timed, adjusted, TRIAL_SETTING.tolerance.time);
      assert.deepEqual(asked.map(({ bound }) => bound.least), held ? [Math.sqrt(5.5 / 5) / 8] : []);
      assert.equal((last.certain ?? 0) > 0, held);
    });
  });

// Split exactly the same polynomial between two layers. A simultaneous
// key of another coordinate must not turn the drawing knot into a pose.
for (const layer of ["stated", "raised", "addition", "addition with a goal", "other key", "own key"] as const)
  test(`only an independent pose constrains coincident knots (${layer})`, (): void => {
    const row = createRowRig("shaft", ["main", "other"], { speed: 2, acceleration: 5 });
    const added = layer === "addition" || layer === "addition with a goal";
    const keyed = layer === "own key" || layer === "other key";
    const required = layer === "own key" || layer === "addition with a goal";
    const key = (at: string, of: string, value: number, rate = 0) => ({
      at: atMoment(at), values: [{ of, axis: "turn", value, rate }],
    });
    const whole = spanOf(atMoment("start"), atMoment("end"));
    withTimed({
      ...TRIAL_SETTING, id: "layers", end: atMoment("end"),
      bodies: [placeBody("shaft", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("middle", 1 / 8), momentAt("end", 1),
        ...(added ? [addOver("extra", "shaft", "main", whole,
          { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] })] : []),
        ...(layer === "addition with a goal" ? [goalOnValue({
          id: "pose", at: atMoment("middle"), body: "shaft", of: "main", axis: "turn",
          value: 11 / 256 + 1 / 32, spread: 0,
        })] : []),
        ...(keyed ? [{
          type: "keys" as const, id: "keys", body: "shaft", pace: { type: "keyed" as const },
          keys: [
            key("start", "main", 0),
            required ? key("middle", "main", 11 / 256, 21 / 32) : key("middle", "other", 0),
            key("end", "main", 1),
          ],
        }] : []),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const knots = Float64Array.of(0, 1 / 8, 1);
      const cubic = Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2);
      const line = Float64Array.of(0, 1 / 4, 0, 0, 1 / 32, 1 / 4, 0, 0);
      const curve = (coefficients: Float64Array): IAutoMovieStagedCurve => ({
        kind: "scalar", width: 1, times: knots, coefficients,
      });
      const piece = (coefficients: Float64Array) => ({
        ...base.pieces[0]!, coordinates: [curve(coefficients), null],
      });
      const half = cubic.map((value) => value / 2);
      const split = layer === "stated" || layer === "raised";
      const difference = { ...piece(split ? half : cubic), place: null, attitude: null };
      const movement: IMovement = {
        ...base, led: [], masses: [], corrections: [difference],
        pieces: [piece(added ? cubic.map((value, i) => value + line[i]!) : cubic)],
        stated: layer === "stated" ? [piece(half)] : base.stated,
        raised: layer === "raised" ? [difference] : [],
        added: added ? { ...base.added, parts: [{ statement: 3, body: 0, coordinate: 0, curve: curve(line) }] } : base.added,
      };
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const limits = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      assert.equal(limits[0]!.remains.value, 1);
      assert.equal(limits.at(-1)!.remains.value, -1);
      assert.deepEqual(timing.findings, []);
      const adjusted = timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const asked = stretchPhases(timed, adjusted, TRIAL_SETTING.tolerance.time);
      assert.deepEqual({
        early: (limits[0]!.certain ?? 0) > 0,
        durations: asked.map(({ bound }) => bound.least),
      }, { early: required, durations: required ? [Math.sqrt(5.5 / 5) / 8] : [] });
    });
  });

for (const boundary of ["resumed", "locked"] as const)
  test(`the finished prefix fixes the next interval (${boundary})`, (): void => {
    const row = createRowRig("spindle", ["pin"], { speed: 2, acceleration: 5 });
    const locked = boundary === "locked";
    withTimed({
      ...TRIAL_SETTING, id: "tail", end: atMoment("end"),
      bodies: [placeBody("spindle", row, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("release", 7 / 8), momentAt("end", 1),
        ...(locked ? [{
          type: "lock" as const, id: "clamp", during: spanOf(atMoment("start"), atMoment("release")),
          coordinates: [{ body: "spindle", of: "pin", axis: "turn" }],
        }] : []),
        goalOnValue({ id: "arrive", body: "spindle", of: "pin", axis: "turn", at: atMoment("end"),
          value: locked ? 11 / 256 : 1, spread: 0 }),
      ],
    }, (whole) => {
      const base = acceptStaged(layBase(whole));
      const begin = whole.schedule.seconds.indexOf(7 / 8);
      assert.ok(begin >= 0);
      const timed = locked ? whole : { ...whole, begin };
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 7 / 8, 1),
        coefficients: locked ? Float64Array.of(0, 0, 0, 0, 0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 245 / 256, 21 / 32, -9 / 4, -2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve] };
      const movement: IMovement = {
        ...base, led: [], masses: [], pieces: [piece], locks: holdLocks(timed, [piece]),
        corrections: [{ ...piece, place: null, attitude: null }],
      };
      assert.equal(movement.locks!.length, locked ? 1 : 0);
      const { checked, timing } = acceptStaged(checkMovement(timed, movement, null, null));
      const limits = checked.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration");
      const last = limits.at(-1)!;
      assert.equal(last.remains.value, locked ? 1 : -1);
      assert.equal(last.certain, 0.5);
      assert.ok(last.interval.start >= 7 / 8);
      assert.equal(timing.violations.filter(({ of }) => of.type === "limit" && of.field === "acceleration").at(-1)!.certain, 0.5);
    });
  });

// One joint has two axes, the other one is named like an axis of the first.
// The printed limits may coincide but their coordinates remain independent.
for (const layer of ["correction", "addition"] as const)
  for (const [joint, reverse, scale, both] of [
    ["motor", false, 1, false],
    ["motor", true, 1, false],
    ["elsewhere", false, 1, false],
    ["elsewhere", true, 8, false],
    ["motor", false, 1, true],
    ["motor", true, 8, true],
  ] as const)
    test(`a ${layer} follows its own coordinate across display names (${joint}, reversed ${reverse})${both ? " with simultaneous limits" : ""}`, (): void => {
      const single: string = "motor.turn";
      const row = createRowRig("shaft", reverse ? [single, joint] : [joint, single], {
        speed: 2 * scale, acceleration: 5 * scale,
      });
      const rig: IAutoMovieRig = {
        ...row,
        joints: row.joints!.map((one) => {
          if (one.id === single) return one;
          assert.equal(one.motion.type, "axes");
          const turn = one.motion.axes[0]!;
          return { ...one, motion: { ...one.motion, axes: [
            turn, { ...turn, id: "tilt", direction: { x: 0, y: 1, z: 0 } },
          ] } };
        }),
      };
      const added: boolean = layer === "addition";
      withTimed({
        ...TRIAL_SETTING, id: "independent", end: atMoment("done"),
        bodies: [placeBody("shaft", rig, {}, true)],
        statements: [
          momentAt("start", 0), momentAt("done", 1),
          ...(added ? [addOver("offset", "shaft", single, spanOf(atMoment("start"), atMoment("done")),
            { type: "wave", period: 1, sines: [{ amplitude: scale, phase: 0 }] })] : []),
          ...(both && !added ? [
            momentAt("mark", 1 / 8),
            goalOnValue({
              id: "required", at: atMoment("mark"), body: "shaft", of: joint, axis: "turn",
              value: 11 * scale / 256, spread: 0,
            }),
          ] : []),
        ],
      }, (timed) => {
        const base = acceptStaged(layBase(timed));
        const curve: IAutoMovieStagedCurve = {
          kind: "scalar", width: 1, times: Float64Array.of(0, 1 / 8, 1),
          coefficients: Float64Array.from(
            added ? [0, 3, 0, 0, 3 / 8, 3, 0, 0] : [0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2],
            (value) => scale * value,
          ),
        };
        const axes = timed.staging.bodies[0]!.rig.coordinates;
        const coordinate: number = axes.findIndex(({ of }) => of === single);
        assert.ok(coordinate >= 0);
        const piece = { ...base.pieces[0]!, coordinates: axes.map((_, i) => i === coordinate ? curve : null) };
        const movement: IMovement = {
          ...base, pieces: [piece], led: [], masses: [],
          corrections: added ? [] : [{ ...piece, place: null, attitude: null }],
          added: { ...base.added, parts: added ? [{ statement: 2, body: 0, coordinate, curve }] : [] },
        };
        const first = acceptStaged(checkMovement(timed, movement, null, null));
        if (both) {
          // Only one of the two axes has a mandatory intermediate pose or an
          // addition. Identical misses at the same second cannot tell them apart.
          const other = axes.findIndex(({ of, axis }) => of === joint && axis === "turn");
          assert.ok(other >= 0);
          const paired = { ...piece, coordinates: axes.map((_, i) => i === coordinate || i === other ? curve : null) };
          const pair: IMovement = {
            ...movement, pieces: [paired],
            corrections: added ? [] : [{ ...paired, place: null, attitude: null }],
          };
          const fresh = acceptStaged(checkMovement(timed, pair, null, null));
          const reused = acceptStaged(checkMovement(timed, pair, null, first));
          assert.deepEqual(reused.checked, fresh.checked);
          assert.deepEqual(reused.timing, fresh.timing);
          const misses = fresh.checked.answers.requirements.flatMap(({ violations }) => violations)
            .filter(({ of }) => of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
          assert.deepEqual([...new Set(misses.map(({ reads }) => reads[0]!.coordinates[0]))], [coordinate, other].sort((a, b) => a - b));
          const below = fresh.timing;
          const retimed = below.violations.filter(({ of }) => of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
          assert.deepEqual(stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time).map(({ bound }) => bound.least),
            [added ? 1.5 : Math.sqrt(5.5 / 5) / 8]);
          if (added) assert.ok(below.findings.length > 0);
          else assert.deepEqual(retimed.filter(({ certain }) => (certain ?? 0) > 0).map(({ certain }) => certain), [scale / 2]);
          return;
        }
        const { checked } = first;
        const measured = checked.violations.filter(({ of }) =>
          of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
        assert.equal(Math.max(...measured.map(({ remains }) => remains.value)), scale);
        const below = first.timing;
        const retimed = below.violations.filter(({ of }) => of.type === "limit" && of.field === (added ? "speed" : "acceleration"));
        assert.deepEqual(stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time), []);
        if (added) assert.ok(below.findings.length > 0);
        else assert.equal(retimed.length, measured.length);
      });
    });
