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
