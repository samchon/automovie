import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { cutSpans } from "./cutSpans";

const ids: readonly string[] = ["first", "middle", "last"];
const during: IAutoMovieMotionInterval = { start: 0, end: 2 };

function stage(from: string, to: string): IAutoMovieStaging {
  return {
    ...TRIAL_SETTING, id: "shared", end: atMoment("end"),
    bodies: ids.map((id: string): IAutoMovieStagingBody =>
      placeBody(id, createReachRig(id, ["x"], 1, 0), {}, true)),
    statements: [
      momentAt("start", 0), momentAt("cut", 1), momentAt("end", 2),
      meetAt("early", spanOf(atMoment("start"), atMoment("cut")), onBody("first", "tip"), onBody("middle", "tip")),
      meetAt("next", spanOf(atMoment(from), atMoment(to)), onBody("middle", "tip"), onBody("last", "tip")),
    ],
  };
}

function miss(...bodies: number[]): AutoMovieKinematicsBaseChecking.IViolation {
  return {
    of: { type: "limit", body: ids[bodies[0]!]!, part: "tip", field: "clearance", limit: { value: 0, unit: "m" } },
    statement: -1, bodies: Int32Array.from(bodies), interval: { start: 0, end: 1 },
    worst: 0.5, remains: { value: -0.02, unit: "m" },
  };
}

function select(
  timed: ITimed,
  current: readonly number[],
  violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
): readonly IAutoMovieResolvedSpan[] {
  const next: IAutoMovieResolvedStatement = timed.staging.statements.find(
    (one: IAutoMovieResolvedStatement): boolean => one.address.path.at(-1) === "early",
  )!;
  function step(bodies: readonly number[], to: number): AutoMovieKinematicsStretchOrder.IStep {
    return {
      stretches: bodies.map((body: number): AutoMovieKinematicsStretchOrder.IStretch => ({ body, from: next.from, to })),
      runs: [], after: new Int32Array(),
    };
  }
  const steps: AutoMovieKinematicsStretchOrder.IStep[] = [
    step(current, next.to),
    step(ids.flatMap((_: string, body: number): number[] => current.includes(body) ? [] : [body]), 1),
  ];
  const span: IAutoMovieResolvedSpan = {
    interval: during, violated: during, worst: 0.5, seconds: Float64Array.of(0.5, 1, 1.5),
    statements: Int32Array.from(timed.staging.statements.flatMap(
      (one: IAutoMovieResolvedStatement, index: number): number[] => one.statement.type === "relation" ? [index] : [],
    )),
    violations: Int32Array.from(violations, (_: AutoMovieKinematicsBaseChecking.IViolation, index: number): number => index),
    unknowns: ids.map((_: string, body: number): IAutoMovieResolvedSpan["unknowns"][number] =>
      ({ body, root: false, coordinates: Int32Array.of(0) })),
  };
  return cutSpans({ ...timed, steps }, 0, {
    spans: [span], violations, untested: [],
    answers: { requirements: [], supports: [], clearances: [] },
  });
}

describe("A correction shared by successive contacts", (): void => {
  test("a planted tip is solved when the root starts its approach", () => {
    const input = stage("start", "end");
    withTimed({
      ...input,
      bodies: input.bodies.map((one) => one.id === "middle" ? { ...one, fixed: false } : one),
      statements: [...input.statements, {
        ...goalOnPlace("move", atMoment("end"), onBody("middle"), { x: 0, y: 0.1, z: 0 }),
        approach: { from: atMoment("cut") },
      }],
    }, (timed) => {
      const statement = timed.staging.statements.findIndex((one) => one.address.path.at(-1) === "next");
      const steps: AutoMovieKinematicsStretchOrder.IStep[] = [{
        stretches: [{ body: 1, from: 0, to: 1 }], runs: [], after: new Int32Array(),
      }];
      const [span] = cutSpans({ ...timed, steps }, 0, {
        spans: [{
          interval: during, violated: during, worst: 1.5, seconds: Float64Array.of(1.5),
          violations: Int32Array.of(0), statements: Int32Array.of(statement),
          unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
        }],
        violations: [{ ...miss(1), statement, worst: 1.5, interval: { start: 1.25, end: 1.75 } }],
        untested: [], answers: { requirements: [], supports: [], clearances: [] },
      });
      assert.deepEqual(span!.seconds, Float64Array.of(1, 1.5));
    });
  });

  test("a missed hold solves the incoming decision pose once and a later miss leaves it alone", () => {
    withTimed(stage("start", "end"), (timed) => {
      const early = timed.staging.statements.find((one) => one.address.path.at(-1) === "early")!;
      const statement = timed.staging.statements.findIndex((one) => one.address.path.at(-1) === "next");
      const span: IAutoMovieResolvedSpan = {
        interval: during, violated: during, worst: 0.5,
        seconds: Float64Array.of(0, 2), violations: Int32Array.of(0), statements: Int32Array.of(statement),
        unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
      };
      const steps: AutoMovieKinematicsStretchOrder.IStep[] = [{
        stretches: [{ body: 1, from: early.from, to: 1 }], runs: [], after: new Int32Array(),
      }];
      const solve = (end: number, cut: number | null) => cutSpans({ ...timed, steps, cut }, 0, {
        spans: [span], violations: [{ ...miss(1), statement, interval: { start: 0, end } }],
        untested: [], answers: { requirements: [], supports: [], clearances: [] },
      })[0]!.seconds;
      assert.deepEqual(solve(1.5, early.to), Float64Array.of(0, 1, 2));
      assert.deepEqual(solve(0.75, early.to), Float64Array.of(0, 2));
      assert.deepEqual(solve(1.5, null), Float64Array.of(0, 2));
    });
  });

  test("a second that names the instant of a decision or of a lock is solved once, at the stated one", () => {
    withTimed(stage("start", "end"), (timed) => {
      const early = timed.staging.statements.find((one) => one.address.path.at(-1) === "early")!;
      const statement = timed.staging.statements.findIndex((one) => one.address.path.at(-1) === "next");
      const steps: AutoMovieKinematicsStretchOrder.IStep[] = [{ stretches: [{ body: 1, from: early.from, to: 1 }], runs: [], after: new Int32Array() }];
      const solve = (found: number, cut: number | null, lock?: number) => [...cutSpans({ ...timed, steps, cut }, 0, {
        spans: [{
          interval: during, violated: during, worst: 0.5, seconds: Float64Array.of(0, found, 2),
          violations: Int32Array.of(0), statements: Int32Array.of(statement),
          unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
        }], violations: [{ ...miss(1), statement, interval: { start: 0, end: 1.5 } }],
        untested: [], answers: { requirements: [], supports: [], clearances: [] },
      }, lock === undefined ? [] : [
        { statement, body: 1, coordinate: 0, interval: { start: lock, end: 1.75 }, value: 0, rate: 0 },
      ])[0]!.seconds];
      const beside: number = 1 - Number.EPSILON;
      assert.deepEqual(solve(beside, early.to), [0, 1, 2]);
      assert.deepEqual(solve(1, null, beside), [0, 1, 2]);
      assert.deepEqual(solve(0.999, early.to), [0, 0.999, 1, 2]);
      assert.deepEqual(solve(1, null, 0.999), [0, 0.999, 1, 2]);
    });
  });

  test("the following contact cannot hold up an earlier pair", (): void => {
    withTimed(stage("cut", "end"), (timed: ITimed): void => {
      const [first]: readonly IAutoMovieResolvedSpan[] = select(timed, [0, 1], [miss(0), miss(2)]);
      assert.ok(first, "the first and middle tips can move independently of the last tip until the cut");
      assert.deepEqual(Array.from(first.violations), [0]);
      assert.deepEqual(first.unknowns.map(({ body }: IAutoMovieResolvedSpan["unknowns"][number]): number => body), [0, 1]);
      assert.deepEqual(Array.from(first.seconds), [0.5, 1]);
      assert.deepEqual(select(timed, [0, 1], [miss(2)]), []);
      assert.deepEqual(select(timed, [0, 1], [miss(0, 2)]), []);
      assert.deepEqual(select(timed, [0], [miss(0)]), []);
    });
  });
  test("the independent part of a step can move while the other waits for a partner", (): void => {
    withTimed(stage("cut", "end"), (timed: ITimed): void => {
      const [last]: readonly IAutoMovieResolvedSpan[] = select(timed, [0, 2], [miss(0), miss(2)]);
      assert.deepEqual(Array.from(last!.violations), [1]);
      assert.deepEqual(last!.unknowns.map(({ body }: IAutoMovieResolvedSpan["unknowns"][number]): number => body), [2]);
    });
  });
  test("an instant at the cut joins both intervals", (): void => {
    withTimed(stage("cut", "cut"), (timed: ITimed): void => {
      assert.deepEqual(select(timed, [0, 1], [miss(0)]), []);
    });
  });
  test("a simultaneous chain waits for the last body even when only the first one misses", (): void => {
    withTimed(stage("start", "end"), (timed: ITimed): void => {
      assert.deepEqual(select(timed, [0, 1], [miss(0)]), []);
      const [whole]: readonly IAutoMovieResolvedSpan[] = select(timed, [0, 1, 2], [miss(0)]);
      assert.deepEqual(Array.from(whole!.violations), [0]);
    });
  });

  test("indexes locked coordinates once across many spans instead of rescanning per coordinate", (): void => {
    withTimed(stage("start", "end"), (timed: ITimed): void => {
      const early = timed.staging.statements.find((one) => one.address.path.at(-1) === "early")!;
      const statement = timed.staging.statements.findIndex((one) => one.address.path.at(-1) === "next");
      const steps: AutoMovieKinematicsStretchOrder.IStep[] = [{
        stretches: [{ body: 0, from: early.from, to: 1 }, { body: 1, from: early.from, to: 1 }],
        runs: [], after: new Int32Array(),
      }];
      const spanCount: number = 30;
      const spans: IAutoMovieResolvedSpan[] = Array.from({ length: spanCount }, (): IAutoMovieResolvedSpan => ({
        interval: during, violated: during, worst: 0.5, seconds: Float64Array.of(0, 2),
        violations: Int32Array.of(0), statements: Int32Array.of(statement),
        unknowns: [
          { body: 0, root: false, coordinates: Int32Array.of(0) },
          { body: 1, root: false, coordinates: Int32Array.of(0) },
        ],
      }));
      const lockCount: number = 40;
      const rawLocks = Array.from({ length: lockCount }, (_, i) => ({
        statement,
        body: i === 0 ? 1 : 2,
        coordinate: 0,
        interval: { start: i === 0 ? 0.6 : 0.2, end: i === 0 ? 1.5 : 1.8 },
        value: 0,
        rate: 0,
      }));
      let lockReads: number = 0;
      const countedLocks = new Proxy(rawLocks, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++lockReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const cut = cutSpans(
        { ...timed, steps },
        0,
        {
          spans,
          violations: [{ ...miss(1), statement, interval: { start: 0, end: 1.5 } }],
          untested: [],
          answers: { requirements: [], supports: [], clearances: [] },
        },
        countedLocks,
      );
      assert.equal(cut.length, spanCount);
      for (const one of cut) assert.deepEqual([...one.seconds], [0, 0.6, 2]);
      // Indexed once in O(|locked|); per-coordinate rescans read locked O(spans * coords * |locked|) > 2400 times.
      assert.equal(lockReads, lockCount);
    });
  });
});
