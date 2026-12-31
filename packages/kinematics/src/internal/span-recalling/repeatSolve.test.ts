import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { ITimed } from "../leg-solving/ITimed";
import { standPieces } from "../piece-joining/standPieces";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import type { IReplay } from "./IReplay";
import { firstChangedWish } from "./firstChangedWish";
import { repeatSolve } from "./repeatSolve";
import { sameInput } from "./sameInput";
import { samePrefix } from "./samePrefix";

const empty = (): IReplay.IHistory => ({ targets: [], spans: [], folds: [] });

test("adding and removing a late goal recalls only solves strictly before its earliest read", () => {
  const late = goalOnPlace("late", atMoment("end"), onBody("crate"), { x: 1, y: 0, z: 0 });
  withTimed(createDrive([]), (timed) => {
    withTimed(createDrive([late]), ({ staging, reads }) => {
      const edited = { ...timed, staging, reads };
      const executed: number[] = [];
      let restored = 0;
      const play = (at: ITimed, before?: IReplay.IHistory) => {
        const now = empty();
        const replay: IReplay = { before, now, poses: {
          begin() {}, end: () => [], restore: () => { ++restored; return true; },
        } };
        const next = { ...at, replay };
        for (const second of [1, 2, 4])
          repeatSolve(next, now.targets, before?.targets, [], second, second, () => {
            executed.push(second);
            return { success: true, value: null };
          }, (value) => value);
        return now;
      };
      const cold = play(timed);
      const added = play(edited, cold);
      play(timed, added);
      assert.deepEqual(executed, [1, 2, 4, 4, 4]);
      assert.equal(restored, 4);
      // An unrelated edit to the reverse dependencies or a changed selection
      // cannot be explained by the added goal.
      const original = cold.targets[0]!.ground;
      const changed = added.targets[0]!.ground;
      assert.equal(firstChangedWish(original, changed), 4);
      assert.equal(firstChangedWish(changed, original), 4);
      const bounds = staging.durations;
      const arrival = bounds.at(-1)!;
      assert.deepEqual(arrival.statement, staging.statements.at(-1)!.address);
      for (const invalid of [
        { ...arrival, least: arrival.least * 2 },
        { ...arrival, prefers: 4 },
        { ...arrival, statement: { path: ["late"], passes: [0] } },
        { ...arrival, from: staging.statements[1]!.from },
      ]) {
        const changedBound = {
          ...changed, staging: { ...staging, durations: [...bounds.slice(0, -1), invalid] },
        };
        assert.equal(firstChangedWish(original, changedBound), -Infinity);
        assert.equal(firstChangedWish(changedBound, original), -Infinity);
      }
      const priorBound = bounds.map((bound, i) => i ? bound : { ...bound, most: bound.most === 0 ? 1 : 0 });
      assert.equal(firstChangedWish(original, {
        ...changed, staging: { ...staging, durations: priorBound },
      }), -Infinity);
      const bodies = reads.bodies.map((body, i) => i ? body : { ...body, root: Int32Array.of(0) });
      assert.equal(firstChangedWish(original, { ...changed, reads: { ...reads, bodies } }), -Infinity);
      assert.equal(firstChangedWish(original, { ...changed, cut: 0 }), -Infinity);
      const preview = {
        ...cold,
        targets: cold.targets.map((one) => one && { ...one, through: 4 }),
      };
      executed.length = 0;
      play(edited, preview);
      assert.deepEqual(executed, [1, 2, 4]);
    });
  });
});

test("successive solves compare each cubic once and revisit the outgoing side at a knot", () => {
  withTimed(createDrive([]), (timed) => {
    const [body] = standPieces(timed.passes, timed.staging, timed.schedule.seconds);
    for (const size of [16, 32]) {
      let reads = 0;
      const times = Float64Array.from({ length: size + 1 }, (_, i) => 4 * i / size);
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times,
        coefficients: new Proxy(new Float64Array(4 * size), {
          get(values, key) {
            if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
            return Reflect.get(values, key, values);
          },
        }),
      };
      const run = (coordinate: IAutoMovieStagedCurve, before?: IReplay.IHistory) => {
        const now = empty();
        const replay: IReplay = { before, now, poses: {
          begin() {}, end: () => [], restore: () => true,
        } };
        const next = { ...timed, replay };
        const pieces = [{ ...body!, coordinates: [coordinate] }];
        const executed: number[] = [];
        for (const second of [...times, 0])
          repeatSolve(next, now.targets, before?.targets, pieces, second, null, () => {
            executed.push(second);
            return { success: true, value: null };
          }, (value) => value);
        return { now, executed };
      };
      const old = run(curve).now;
      const coefficients = new Float64Array(4 * size);
      assert.deepEqual(run({ ...curve, coefficients }, old).executed, []);
      assert.equal(reads, 4 * size);
      const changed = coefficients.slice();
      changed[4 * (size - 1) + 1] = -0;
      assert.deepEqual(run({ ...curve, coefficients: changed }, old).executed, [times[size - 1], 4]);
      assert.deepEqual(run({ ...curve, coefficients, terminal: Float64Array.of(1) }, old).executed, [4]);
      // A shared curve in the old edition can have distinct successors.
      // Reading either one must not evict or validate the other's prefix.
      const prefixes = new WeakMap<IAutoMovieStagedCurve, IReplay.IPrefix>();
      const shared = [{ ...body!, coordinates: [curve, curve] }];
      const split = [{ ...body!, coordinates: [{ ...curve, coefficients }, { ...curve, coefficients: changed }] }];
      reads = 0;
      for (const second of times)
        assert.equal(samePrefix(shared, split, second, prefixes), second < times[size - 1]!);
      assert.equal(samePrefix(shared, split, 0, prefixes), true);
      assert.equal(reads, 8 * size - 2);
    }
  });
});

test("forward reads propagate edits back across several moments regardless of declaration order", () => {
  for (const order of [[1, 2, 3], [3, 2, 1]]) {
    const goal = (at: number, x: number) =>
      goalOnPlace("g" + at, atMoment("t" + at), onBody("crate"), { x, y: 0, z: 0 });
    const drive = createDrive([momentAt("t1", 1), momentAt("t2", 2), momentAt("t3", 3),
      ...order.map((at) => goal(at, at))]);
    withTimed(drive, (timed) => {
      const { staging, reads, schedule, begin, cut, rates, holders, opened, tracks, ways, rolling } = timed;
      const number = (at: number) => staging.statements.findIndex(({ statement }) => statement.id === "g" + at);
      const from = (at: number) => staging.statements[number(at)]!.from;
      const was: IReplay.IGround = {
        staging, schedule, begin, cut, rates, holders, opened, tracks, ways, rolling,
        reads: { ...reads, statements: reads.statements.map((read, index) => {
          const source = [1, 2, 3].find((at) => number(at) === index);
          return source === undefined ? read : {
            ...read, values: [{ moment: from(source === 3 ? 1 : source + 1), of: { type: "frame" as const, frame: 0 } }],
          };
        }) },
      };
      const changed = { ...staging, statements: staging.statements.map((one, index) =>
        index === number(3) ? { ...one, statement: { ...one.statement, rank: 5 } } : one) };
      assert.equal(firstChangedWish(was, { ...was }), Infinity);
      assert.equal(firstChangedWish(was, { ...was, staging: changed }), 1);
      assert.equal(firstChangedWish(was, { ...was, cut: from(2) }), -Infinity);
    });
  }
});

test("both sides of a seam belong to the solved prefix, later pieces do not", () => {
  withTimed(createDrive([]), (timed) => {
    const [body] = standPieces(timed.passes, timed.staging, timed.schedule.seconds);
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1,
      times: Float64Array.of(0, 1, 2, 3),
      coefficients: Float64Array.of(0, 1, 0, 0, 1, 1, 0, 0, 2, 1, 0, 0),
    };
    const one = { ...body!, coordinates: [curve] };
    for (const [slot, expected] of [[2, false], [6, false], [10, true]] as const) {
      const coefficients = curve.coefficients.slice();
      coefficients[slot] = -0;
      const changed = { ...curve, coefficients };
      assert.equal(samePrefix([one], [{ ...one, coordinates: [changed] }], 1), expected);
    }
    assert.equal(samePrefix([one], [{ ...one, holder: 1 }], 1), false);
    const ending = (value: number) => ({
      ...one, coordinates: [{ ...curve, terminal: Float64Array.of(value) }],
    });
    assert.equal(samePrefix([ending(1)], [ending(2)], 2.99), true);
    assert.equal(samePrefix([ending(1)], [ending(2)], 3), false);
    assert.equal(samePrefix([ending(0)], [ending(-0)], 4), false);
    assert.equal(samePrefix([ending(1)], [ending(1)], 4), true);
    const repeated = { ...curve, repeats: { count: 2, rise: Float64Array.of(1) } };
    assert.equal(samePrefix([one], [{ ...one, coordinates: [repeated] }], 1), false);
    const still = (value: number) => ({
      ...one, coordinates: [{ ...curve, times: Float64Array.of(0), coefficients: Float64Array.of(value) }],
    });
    assert.equal(samePrefix([still(0)], [still(0)], 0), true);
    assert.equal(samePrefix([still(0)], [still(-0)], 0), false);
    assert.equal(samePrefix([still(0)], [one], 0), false);
  });
});

test("a rate edit at a pause reopens the seam but leaves the earlier solve reusable in both directions", () => {
  withTimed(createDrive([]), (timed) => {
    const [body] = standPieces(timed.passes, timed.staging, timed.schedule.seconds);
    let solves = 0;
    let restores = 0;
    const ask = (rate: number, through: number, before?: IReplay.IHistory) => {
      const now = empty();
      const replay: IReplay = { before, now, poses: {
        begin() {}, end: () => [],
        restore: () => { ++restores; return true; },
      } };
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(3, 0, 0, 0, 3, rate, 0, 0),
      };
      const pieces = [{ ...body!, coordinates: [curve] }];
      const answer = repeatSolve({ ...timed, replay }, now.targets, before?.targets, pieces, through, null, () => {
        ++solves;
        return { success: true, value: null };
      }, (value) => value);
      assert.deepEqual(answer, { success: true, value: null });
      return now;
    };
    for (const through of [0.5, 1]) {
      solves = restores = 0;
      const first = ask(-3, through);
      const edited = ask(-1, through, first);
      ask(-3, through, edited);
      assert.deepEqual([solves, restores], through < 1 ? [1, 2] : [3, 0]);
    }
  });
});

test("a clean solve restores once, a changed question, refusal or finding executes again", () => {
  withTimed(createDrive([]), (timed) => {
    const warning = AutoMovieKinematicsFindingPlacing.write({
      kind: "missing", severity: "warning", value: null, segments: ["bodies", 0],
      expected: "A known speed", reason: "The speed was left out.", fix: "State the speed.",
    });
    let solves = 0;
    let restores = 0;
    const ask = (before?: IReplay.IHistory, input = 0, mode = "clean") => {
      const now = empty();
      const replay: IReplay = { before, now, poses: {
        begin() {}, end: () => [],
        restore: () => { ++restores; return mode !== "refused"; },
      } };
      const next: ITimed = { ...timed, replay, passes: { ...timed.passes, tell: () => undefined } };
      const answer = repeatSolve(next, now.targets, before?.targets, [], 1, input, (at) => {
        ++solves;
        if (mode === "told") at.passes.tell(warning);
        if (mode === "failure") return { success: false, value: null, errors: [{ ...warning, severity: "error" }] };
        return { success: true, value: null, ...(mode === "warning" && { warnings: [warning] }) };
      }, (value) => value);
      assert.equal(answer.success, mode !== "failure");
      if (mode === "warning") assert.deepEqual(answer.warnings, [warning]);
      return now;
    };
    const cold = ask();
    const warm = ask(cold);
    assert.deepEqual([solves, restores], [1, 1]);
    ask({ ...warm, componentsOnly: true });
    assert.deepEqual([solves, restores], [2, 1]);
    ask(warm, -0);
    assert.deepEqual([solves, restores], [3, 1]);
    ask(warm, 0, "refused");
    assert.deepEqual([solves, restores], [4, 2]);
    for (const mode of ["failure", "told", "warning"]) {
      const count = solves;
      ask(ask(undefined, 0, mode));
      assert.equal(solves, count + 2);
    }
  });
});

test("sameInput compares nested structures iteratively without recursing, preserving order and signed zero", () => {
  assert.equal(sameInput(0, -0), false);
  assert.equal(sameInput(NaN, NaN), true);
  assert.equal(sameInput(Float64Array.of(0, 1), Float64Array.of(-0, 1)), false);
  assert.equal(sameInput(Float64Array.of(1, 2), Float64Array.of(1, 2)), true);
  assert.equal(sameInput(new DataView(new ArrayBuffer(4)), new DataView(new ArrayBuffer(4))), false);
  assert.equal(sameInput(new Map([["a", 1], ["b", 2]]), new Map([["a", 1], ["b", 2]])), true);
  assert.equal(sameInput(new Map([["a", 1], ["b", 2]]), new Map([["b", 2], ["a", 1]])), false);
  assert.equal(sameInput(new Set([1, 2]), new Set([2, 1])), false);
  assert.equal(sameInput(new Set([1, 2]), new Set([1, 2])), true);
  // Positive control: a chain of 20,000 nested objects exceeds V8's recursive call stack
  // under recursive sameInput, but succeeds iteratively.
  const chain = (depth: number, leaf: number): Record<string, unknown> => {
    let node: Record<string, unknown> = { leaf };
    for (let i = 0; i < depth; ++i) node = { next: node };
    return node;
  };
  assert.equal(sameInput(chain(20000, 1), chain(20000, 1)), true);
  assert.equal(sameInput(chain(20000, 1), chain(20000, -1)), false);
});

test("firstChangedWish localizes transform-only relation edits to the relation start and rejects structural changes", () => {
  const drive = createDrive([
    momentAt("t1", 1),
    momentAt("t2", 2),
    {
      type: "relation",
      id: "hold1",
      during: { type: "interval", from: atMoment("t1"), to: atMoment("t2") },
      meet: "frames",
      a: {
        type: "offset",
        from: { type: "world" },
        by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      b: onBody("crate"),
      hold: {},
    },
  ]);
  withTimed(drive, (timed) => {
    const { staging, reads, schedule, begin, cut, rates, holders, opened, tracks, ways, rolling } = timed;
    const relIndex = staging.statements.findIndex(({ statement }) => statement.id === "hold1");
    assert.ok(relIndex >= 0);
    const was: IReplay.IGround = {
      staging, schedule, reads, begin, cut, rates, holders, opened, tracks, ways, rolling,
    };
    const orig = staging.statements[relIndex]!;
    const relation = orig.statement;
    assert.equal(relation.type, "relation");
    const origA = relation.a;
    assert.equal(origA.type, "offset");
    const frame0 = orig.frames[0]!;
    assert.equal(frame0.type, "fixed");
    // Transform-only edit on a relation frame returns its start second (1), not -Infinity.
    const movedStaging = {
      ...staging,
      statements: staging.statements.map((one, index) =>
        index !== relIndex
          ? one
          : {
              ...one,
              statement: {
                ...relation,
                a: {
                  ...origA,
                  by: {
                    ...origA.by,
                    position: { ...origA.by.position, z: 0.02 },
                  },
                },
              },
              frames: [
                {
                  ...frame0,
                  transform: {
                    ...frame0.transform,
                    position: { ...frame0.transform.position, z: frame0.transform.position.z + 0.02 },
                  },
                },
                ...orig.frames.slice(1),
              ],
            },
      ),
    };
    assert.equal(firstChangedWish(was, { ...was, staging: movedStaging }), 1);

    // Changing a structural relation field (meet / hold / rank) still falls back to -Infinity.
    const structuralStaging = {
      ...staging,
      statements: staging.statements.map((one, index) =>
        index !== relIndex
          ? one
          : { ...one, statement: { ...relation, meet: "surfaces" as const } },
      ),
    };
    assert.equal(firstChangedWish(was, { ...was, staging: structuralStaging }), -Infinity);

    // Changing frame topology (link index) falls back to -Infinity.
    const topologyStaging = {
      ...staging,
      statements: staging.statements.map((one, index) =>
        index !== relIndex
          ? one
          : {
              ...one,
              frames: [{ ...frame0, body: 0 }, ...orig.frames.slice(1)],
            },
      ),
    };
    assert.equal(firstChangedWish(was, { ...was, staging: topologyStaging }), -Infinity);
  });
});
