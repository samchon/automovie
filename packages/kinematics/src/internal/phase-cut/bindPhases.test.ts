import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { createBlockRig } from "../test/trial/createBlockRig";
import { bindPhases } from "./bindPhases";
import { cutPhases } from "./cutPhases";
import { greatestSum } from "./greatestSum";

test("only distinct inserted phase boundaries charge the caller", () => {
  const { staging, seconds } = stateBodies({
    bodies: [], statements: [], instants: { start: 0, middle: 0.5, same: 0.5, last: 1 },
  });
  const cut = bindPhases(cutPhases);
  let count = 0;
  const props = { staging, seconds, missed: [], onBoundary: () => ++count };
  const first = cut(props);
  assert.ok(first.success);
  assert.equal(count, 3);
  assert.equal(cut({ ...props, seconds: seconds.slice() }), first);
  assert.equal(count, 3);
  const moved = seconds.map((second) => second === 0.5 ? 0.75 : second);
  assert.ok(cut({ ...props, seconds: moved }).success);
  assert.equal(count, 6);
});

test("equal settings reuse even a failed phase cut and a new second runs every check", (): void => {
  const { staging, seconds } = stateBodies({ bodies: [], statements: [], instants: { start: 0, middle: 0.5, last: 1 } });
  let cuts = 0;
  const cut = bindPhases((props) => {
    ++cuts;
    return cutPhases(props);
  });
  const first = cut({ staging, seconds, missed: [] });
  assert.ok(first.success);
  const copy = { ...staging, statements: staging.statements.map((one) => ({ ...one, cuts: one.cuts.slice(), moments: one.moments.slice() })) };
  assert.equal(cut({ staging: copy, seconds: seconds.slice(), missed: [] }), first);
  assert.equal(cuts, 1);
  const signed = seconds.slice();
  signed[0] = -0;
  cut({ staging, seconds: signed, missed: [] });
  assert.equal(cuts, 2);
  const outside = seconds.map((one) => one === 0.5 ? -1 : one);
  const bad = cut({ staging, seconds: outside, missed: [] });
  assert.equal(bad.success, false);
  assert.equal(cut({ staging: copy, seconds: outside.slice(), missed: [] }), bad);
  assert.equal(cuts, 3);
  assert.deepEqual(cut({ staging, seconds, missed: [] }), first);
  assert.equal(cuts, 4);
});

test("an unused next pass, its address and a changed time in the same buffer decide the cut", (): void => {
  const { staging, seconds } = stateBodies({ bodies: [], statements: [] });
  const times = Float64Array.of(...seconds, 2);
  const moment = staging.moments.at(-1)!;
  const props = (name: string, side: "begin" | "at") => ({
    staging: { ...staging, moments: [
      ...staging.moments, { ...moment, side, statement: { path: [name], passes: [] } },
    ] },
    seconds: times, missed: [],
  });
  const cut = bindPhases(cutPhases);
  const next = props("next", "begin");
  const extra = props("next", "at");
  const renamed = props("another", "at");
  assert.ok(cut(next).success);
  for (const one of [extra, renamed]) {
    const result = cut(one);
    assert.deepEqual(result, cutPhases(one));
    assert.equal(result.success, false);
    assert.ok(result.errors[0]!.reason.includes(one.staging.moments.at(-1)!.statement!.path[0]!));
    assert.equal(cut(one), result);
  }
  times[times.length - 1] = 0.5;
  const moved = cut(renamed);
  assert.ok(moved.success);
  assert.deepEqual(moved, cutPhases(renamed));
  times[times.length - 1] = 2;
  assert.deepEqual(cut(renamed), cutPhases(renamed));
});

test("C95: greatestSum skips summing pieces when curve upper bounds stay within limit", (): void => {
  const makeCurve = (scale: number): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1,
    times: Float64Array.of(0, 0.5, 1, 1.5, 2),
    coefficients: Float64Array.of(
      scale * 0.2, scale * 0.4, -scale * 0.4, 0,
      scale * 0.3, scale * 0.2, -scale * 0.4, 0,
      scale * 0.25, scale * 0.3, -scale * 0.3, 0,
      scale * 0.2, scale * 0.2, -scale * 0.2, 0,
    ),
  });
  const countReads = (scale: number, limit?: number): { readonly reads: number; readonly result: ReturnType<typeof greatestSum> } => {
    let reads: number = 0;
    const curves = [makeCurve(scale), makeCurve(scale)].map((curve) => new Proxy(curve, {
      get(target, prop, receiver) {
        if (prop === "coefficients") ++reads;
        return Reflect.get(target, prop, receiver);
      },
    }));
    const result = limit === undefined
      ? greatestSum(curves, { start: 0, end: 2 })
      : greatestSum(curves, { start: 0, end: 2 }, limit);
    return { reads, result };
  };
  const under = countReads(0.5, 1 + 1e-9);
  const underFull = countReads(0.5);
  assert.ok(under.result.sum <= 1 + 1e-9);
  assert.ok(underFull.result.sum <= 1 + 1e-9);
  // Bounded check skips sumPieces (which reads coefficients again for merging).
  assert.ok(under.reads < underFull.reads, `${under.reads} < ${underFull.reads}`);

  // Positive control: when individual maxima exceed the limit, exact sumPieces runs and matches unbounded result.
  const over = countReads(2, 1 + 1e-9);
  const overFull = countReads(2);
  assert.deepEqual(over.result, overFull.result);
  assert.ok(over.reads > under.reads, `${over.reads} > ${under.reads}`);
});

test("C96: cutPhases computes each statement span once across checks", (): void => {
  const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const { staging, seconds } = stateBodies({
    bodies: [{ id: "a", rig: block("a") }, { id: "b", rig: block("b") }],
    statements: [],
    instants: { start: 0, mid: 0.5, last: 1 },
  });
  let bodyFromReads: number = 0;
  const countedBodies = staging.bodies.map((body) => new Proxy(body, {
    get(target, prop, receiver) {
      if (prop === "from") ++bodyFromReads;
      return Reflect.get(target, prop, receiver);
    },
  }));
  const answer = cutPhases({
    staging: { ...staging, bodies: countedBodies },
    seconds,
    missed: [],
  });
  assert.ok(answer.success);
  // Each body's span is computed once in cutPhases instead of 3 times across dividePhases, checkIntervals, and checkLifetimes.
  assert.equal(bodyFromReads, staging.bodies.length);
});

test("bindPhases compares cloned records directly without reflective ownKeys enumeration and tracks pickup edits", (): void => {
  const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const { staging, seconds } = stateBodies({
    bodies: [{ id: "a", rig: block("a") }, { id: "b", rig: block("b") }],
    statements: [],
    instants: { start: 0, mid: 0.5, last: 1 },
  });
  let ownKeysCalls: number = 0;
  let cuts: number = 0;
  const wrap = <T extends object>(record: T): T =>
    new Proxy(record, {
      ownKeys(target) {
        ++ownKeysCalls;
        return Reflect.ownKeys(target);
      },
    });
  const cut = bindPhases((props) => {
    ++cuts;
    return cutPhases(props);
  });
  const first = cut({ staging, seconds, missed: [{ duration: 0, by: 0.1 }] });
  assert.equal(cuts, 1);

  const cloned = {
    ...staging,
    moments: staging.moments.map((m) => wrap({ ...m })),
    bodies: staging.bodies.map((b) => wrap({ ...b })),
    statements: staging.statements.map((s) => wrap({ ...s, cuts: s.cuts.slice(), moments: s.moments.slice() })),
  };
  const hit = cut({ staging: cloned, seconds: seconds.slice(), missed: [wrap({ duration: 0, by: 0.1 })] });
  assert.equal(hit, first);
  assert.equal(cuts, 1);
  assert.equal(ownKeysCalls, 0);

  // Editing an optional runtime pickup field on a body must invalidate the cached cut, and undo restores parity.
  const withPickup = {
    ...cloned,
    bodies: staging.bodies.map((b, i) => (i === 1 ? wrap({ ...b, pickup: 2 }) : cloned.bodies[i]!)),
  };
  const edited = cut({ staging: withPickup, seconds, missed: [{ duration: 0, by: 0.1 }] });
  assert.equal(cuts, 2);
  assert.deepEqual(edited, cutPhases({ staging: withPickup, seconds, missed: [{ duration: 0, by: 0.1 }] }));
  const undone = cut({ staging: cloned, seconds, missed: [{ duration: 0, by: 0.1 }] });
  assert.equal(cuts, 3);
  assert.deepEqual(undone, first);
  assert.equal(ownKeysCalls, 0);
});
