import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { judgeSource } from "../condition-judging/judgeSource";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { drawChain } from "../test/drawChain";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { boundNumber } from "./boundNumber";
import { createContext } from "./createContext";
import { measureMotion } from "./measureMotion";
import { sourceSolids } from "./sourceSolids";
import { traceMotion } from "./traceMotion";

test("a solid gap can ignore spin only for a centred sphere", () => {
  const set = (body: number) => ({
    parts: [{ body, links: Int32Array.of(1), solids: new Int32Array() }], carried: false,
  });
  for (const kind of ["sphere", "box"] as const) {
    const played = playStated({
      end: 1, statements: [],
      bodies: [
        { id: "spin", rig: drawWheel({ kind, radius: 0.1 }), values: { hub: [0, 180] } },
        { id: "still", rig: drawWheel({ kind: "sphere", radius: 0.1 }), place: [0, 1, 0] },
      ],
    });
    const source = sourceSolids(createContext(played, null), set(0), set(1), false, { start: 0, end: 1 });
    const rates = source.proof!.rates(0, 1);
    if (kind === "sphere") assert.equal(rates?.[1], 0);
    else assert.equal(rates, null);
  }
});

test("a solid gap on a turning carrier reads only the relative slide", () => {
  const ball = {
    kind: "sphere", id: "ball", material: "steel", radius: 0.1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
  const rig = drawChain("chain", [
    { length: 1, solids: [ball] },
    { length: 1, solids: [{ ...ball, id: "tip" }], motion: { type: "axes", axes: [{
      id: "slide", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0,
    }] } },
  ]);
  const played = playStated({
    end: 1, statements: [],
    bodies: [{ id: "arm", rig, values: { "joint-1": [0, 120], "joint-2": [0, 0.004] } }],
  });
  const set = (link: number) => ({
    parts: [{ body: 0, links: Int32Array.of(link), solids: new Int32Array() }], carried: false,
  });
  const source = sourceSolids(createContext(played, null), set(1), set(2), false, { start: 0, end: 1 });
  const rates = source.proof!.rates(0, 1);
  assert.ok(rates && rates[1]! >= 0.004 && rates[1]! <= 0.004 + 1e-12);
  const middle = source.read(0.5, "right");
  assert.ok(middle.type !== "open" && Math.abs(middle.first - 0.802) < 1e-12);
});

for (const upper of [true, false])
  test(`a solid gap whose rounded value ties a ${upper ? "maximum" : "minimum"} retains its signed miss`, () => {
    const offset = 2 ** -54;
    const ball = (id: string, x: number): playStated.IBody => ({
      id, place: [x, 0, 0],
      rig: {
        type: "rig", id, materials: [{ id: "shell", friction: 0, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "ball", mass: null, solids: [{
            kind: "sphere", id: "surface", material: "shell", radius: 0.5,
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        }],
      },
    });
    const played = playStated({
      end: 1,
      bodies: [ball("one", upper ? -offset : offset), ball("two", 2), ball("farther", upper ? -2 * offset : offset / 2)],
      statements: [],
    });
    const set = (body: number) => ({
      parts: [{ body, links: Int32Array.of(0), solids: new Int32Array() }], carried: false,
    });
    for (const end of [0, 0.1]) {
      const interval = { start: 0, end };
      // Both alternatives round to 1. With a span, present the farther one first.
      const first = end === 0 ? set(0) : { parts: [...set(2).parts, ...set(0).parts], carried: false };
      const source = sourceSolids(createContext(played, null), first, set(1), false, interval);
      const bound = boundNumber(1);
      for (const tolerance of [offset / 4, offset, 2 * offset]) {
        const leaf = judgeSource({
          source, question: { least: upper ? null : bound, most: upper ? bound : null, tolerance },
          measure: 0, follows: false, side: "right", time: 0.001, resolution: tolerance, cost: 1, every: true,
        });
        const parts = leaf.ask(interval);
        assert.equal(parts.length, 1);
        const { miss, value } = parts[0]!;
        assert.ok(value);
        assert.deepEqual([value.first, value.last], [1, 1]);
        assert.deepEqual([value.least, value.most], upper ? [1, 1 + Number.EPSILON] : [1 - Number.EPSILON / 2, 1]);
        const ratio = offset / tolerance;
        assert.deepEqual(miss, { least: ratio, most: ratio, first: ratio, last: ratio });
      }
    }
  });

test.each([-1, 1])("an exact sphere gap survives subtraction at the tolerance boundary (sign %i)", (sign) => {
  const tolerance = 2 ** -10;
  const ball = (id: string, x: number): playStated.IBody => ({
    id, place: [x, 0, 0],
    rig: {
      type: "rig", id, materials: [{ id: "shell", friction: 0, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "ball", mass: null, solids: [{
          kind: "sphere", id: "surface", material: "shell", radius: 0.5,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        }],
      }],
    },
  });
  const set = (body: number) => ({
    parts: [{ body, links: Int32Array.of(0), solids: new Int32Array() }], carried: false,
  });
  for (const side of [1, 0, -1]) {
    const x = sign * side * 2 ** -65;
    const played = playStated({ end: 1, bodies: [ball("one", x), ball("two", 1)], statements: [] });
    for (const end of [0, 0.1]) {
      const interval = { start: 0, end };
      const source = sourceSolids(createContext(played, null), set(0), set(1), false, interval);
      const bound = boundNumber(sign * tolerance);
      const [part] = judgeSource({
        source, question: { least: sign > 0 ? bound : null, most: sign < 0 ? bound : null, tolerance },
        measure: 0, follows: false, side: "right", time: 0.001, resolution: tolerance, cost: 1, every: true,
      }).ask(interval);
      assert.ok(part?.value);
      assert.equal(part.value.least, -x || 0);
      assert.equal(part.value.most, -x || 0);
      assert.equal(part.stalled, undefined);
      assert.equal(part.reached > 1, side === 1);
      assert.equal(part.miss.least > 1, side === 1);
    }
  }
});

test("a distance enclosure at a single instant cannot witness a violation by its farther endpoint", () => {
  const interval = { start: 0, end: 0 };
  const read = () => ({
    type: "range" as const, by: "proof" as const, least: 1, most: 1 + Number.EPSILON, first: 1, last: 1,
    state: null, samples: null, offsets: [[0, Number.EPSILON]] as const,
  });
  const [part] = judgeSource({
    source: { unit: "m", cuts: [], read, enclose: read },
    question: { least: null, most: boundNumber(1), tolerance: Number.EPSILON / 4 },
    measure: 0, follows: false, side: "right", time: 0.001, resolution: 0.001, cost: 1, every: true,
  }).ask(interval);
  assert.ok(part?.stalled);
  assert.deepEqual([part.miss.least, part.miss.most, part.reached], [0, 4, 0]);
});

test("reversing a distance reuses both shapes within a motion", () => {
  const body = (id: string, x: number): playStated.IBody => ({
    id, place: [x, 0, 0],
    rig: createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
  });
  const played = playStated({ end: 1, bodies: [body("left", 0), body("right", 1)], statements: [] });
  const context = createContext(played, null);
  const forms = new Set<unknown>();
  const prepare = context.prepareSolids;
  assert.ok(prepare);
  const counted: typeof context = {
    ...context,
    prepareSolids: (props) => {
      const answer = prepare(props);
      for (const row of answer.value.cores) for (const form of row) forms.add(form);
      return answer;
    },
  };
  const set = (index: number) => ({
    parts: [{ body: index, links: Int32Array.of(0), solids: new Int32Array() }], carried: false,
  });
  const interval = { start: 0, end: 1 };
  const read = (i: number, time: number) => sourceSolids(counted, set(i), set(1 - i), false, interval).read(time, "right");
  const first = read(0, 0);
  assert.equal(first.type, "range");
  assert.ok(first.type === "range" && Math.abs(first.least - 0.8) < 1e-12);
  assert.deepEqual(first, read(1, 0.5));
  assert.equal(forms.size, 2);
  const other = createContext(played, null);
  const again = sourceSolids(other, set(0), set(1), false, interval).read(0, "right");
  assert.deepEqual(again, first);
  const shifted = createContext(playStated({
    end: 1, bodies: [body("left", 0), body("right", 0.15)], statements: [],
  }), null);
  const overlap = sourceSolids(shifted, set(0), set(1), false, interval).read(0, "right");
  assert.ok(overlap.type === "range" && Math.abs(overlap.least + 0.05) < 1e-12);
});

test("sourceSolids and measureMotion preserve all pair-indexed findings, overlap witness on incomplete minimum, and undecided warnings", () => {
  const body = (id: string, x: number): playStated.IBody => ({
    id,
    place: [x, 0, 0],
    rig: createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
  });
  // Group A has body 0 at x=0; Group B has body 1 (overlapping at x=0.15, dist=-0.05), body 2 and body 3.
  const goal: IAutoMovieStagingStatement = {
    type: "goal",
    id: "apart",
    when: { type: "moment", at: atMoment("start") },
    aim: {
      type: "measure",
      measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b0", "b1", "b2"] } },
      within: { least: 0 },
    },
  };
  const played = playStated({
    end: 1,
    bodies: [body("a", 0), body("b0", 0.15), body("b1", 1), body("b2", 2)],
    statements: [goal],
  });
  const setA = { parts: [{ body: 0, links: Int32Array.of(0), solids: new Int32Array() }], carried: false };
  const setB = {
    parts: [1, 2, 3].map((i) => ({ body: i, links: Int32Array.of(0), solids: new Int32Array() })),
    carried: false,
  };

  // 1. Mixed failure: pair 0 is a valid overlapping pair (-0.05 m), while pairs 1 and 2 have bad solid/link prep errors.
  const baseContext = createContext(played, null);
  const badPrepError = (idx: number) =>
    stagedFinding("AutoMoviePhysicsClearancePreparing.prepare", {
      kind: "range",
      segments: ["links", idx, "solids", 0],
      value: -1,
      expected: "Positive size",
      reason: `Link ${idx} solid has invalid size.`,
      fix: "Supply positive dimensions.",
    });
  const prepFailedContext: typeof baseContext = {
    ...baseContext,
    prepareSolids: (props) => {
      const ok = AutoMoviePhysicsClearancePreparing.prepare(props);
      return {
        success: false,
        value: ok.value,
        errors: [badPrepError(2), badPrepError(3)],
      };
    },
  };
  const prepSource = sourceSolids(prepFailedContext, setA, setB, false, { start: 0, end: 0 });
  const prepOpen = prepSource.read(0, "right");
  assert.equal(prepOpen.type, "open");
  assert.equal(prepOpen.findings?.length, 2);
  assert.deepEqual(
    prepOpen.findings?.map((f) => f.segments),
    [["links", 2, "solids", 0], ["links", 3, "solids", 0]],
  );
  assert.equal(prepSource.findings?.().length, 2);

  // 2. Runtime mixed clearance failure: pair 0 is a real overlapping box pair (-0.05 m), while pairs 1 and 2
  // have bare links (`solids: []`) rejected by AutoMoviePhysicsClearanceReading.read with pair-indexed errors.
  const mixedContext: typeof baseContext = {
    ...baseContext,
    prepareSolids: (props) => {
      const ok = AutoMoviePhysicsClearancePreparing.prepare(props);
      assert.ok(ok.success);
      return {
        success: true,
        value: {
          ...ok.value,
          links: ok.value.links.map((link, idx) => (idx >= 2 ? { ...link, solids: [] } : link)),
        },
      };
    },
  };
  const mixedSource = sourceSolids(mixedContext, setA, setB, false, { start: 0, end: 0 });
  const mixedRead = mixedSource.read(0, "right");
  assert.equal(mixedRead.type, "open", "incomplete minimum across unreadable pairs must stay unknown");
  assert.ok(mixedRead.witness && Math.abs(mixedRead.witness.distance + 0.05) < 1e-12 && mixedRead.witness.pair === 0);
  assert.deepEqual(
    mixedRead.findings?.map((f) => [f.kind, f.segments]),
    [["missing", ["pairs", 1, "b"]], ["missing", ["pairs", 2, "b"]]],
  );
  assert.deepEqual(
    mixedSource.findings?.().map((f) => f.segments),
    [["pairs", 1, "b"], ["pairs", 2, "b"]],
  );

  // 2b. End-to-end measureMotion with two malformed solids forwards BOTH preparation errors alongside the unknown span.
  const invalidStaging = {
    ...played.staging,
    bodies: played.staging.bodies.map((b, idx) =>
      idx >= 2
        ? {
            ...b,
            rig: {
              ...b.rig,
              rig: {
                ...b.rig.rig,
                links: b.rig.rig.links.map((link) => ({
                  ...link,
                  solids: link.solids.map((s) =>
                    s.kind === "box"
                      ? { ...s, halfExtents: { ...s.halfExtents, x: -0.1 } }
                      : s,
                  ),
                })),
              },
            },
          }
        : b,
    ),
  };
  const measuredMixed = measureMotion({
    staging: invalidStaging,
    schedule: played.schedule,
    motion: played.motion,
    statement: played.numberOf("apart"),
    measure: 0,
    interval: { start: 0, end: 0 },
    side: "right",
    question: null,
    resolution: 0.001,
  });
  assert.equal(measuredMixed.success, false);
  assert.ok(measuredMixed.value);
  assert.equal(measuredMixed.value.spans[0]!.type, "unknown");
  assert.ok(measuredMixed.errors.length >= 2, `measureMotion must forward all source findings: ${JSON.stringify(measuredMixed.errors)}`);

  // 3. Successful inexact reading with an undecided warning must preserve both value and warning.
  const warn = stagedFinding("AutoMoviePhysicsClearancePreparing.prepare", {
    kind: "undecided",
    severity: "warning",
    segments: ["links", 1, "solids", 0],
    value: 0,
    expected: "Exact surface refinement",
    reason: "Surface refinement stopped at budget.",
    fix: "Increase budget.",
  });
  const warnedContext: typeof baseContext = {
    ...baseContext,
    prepareSolids: (props) => {
      const ok = AutoMoviePhysicsClearancePreparing.prepare(props);
      return { success: true, value: ok.value, warnings: [warn] };
    },
  };
  const warnedSource = sourceSolids(warnedContext, setA, setB, false, { start: 0, end: 0 });
  const warnedRange = warnedSource.read(0, "right");
  assert.equal(warnedRange.type, "range");
  assert.ok(Math.abs(warnedRange.least + 0.05) < 1e-12);
  assert.deepEqual(warnedSource.findings?.().map((f) => [f.kind, f.severity]), [["undecided", "warning"]]);

  // 3b. traceMotion propagates source warnings on a usable curve with success: true and warning severity intact.
  const tracedWarned = traceMotion(
    {
      staging: played.staging,
      schedule: played.schedule,
      motion: played.motion,
      statement: played.numberOf("apart"),
      measure: 0,
      interval: { start: 0, end: 1 },
      tolerance: 0.01,
    },
    warnedContext,
  );
  assert.equal(tracedWarned.success, true);
  assert.deepEqual(
    tracedWarned.warnings?.map((f) => [f.producer, f.kind, f.severity]),
    [["AutoMoviePhysicsClearancePreparing.prepare", "undecided", "warning"]],
  );

  // 3c. traceMotion preserves both error and warning severities separately before null refusal (never promoting warnings into errors).
  const warnedRefusalContext: typeof baseContext = {
    ...baseContext,
    prepareSolids: (props) => {
      const ok = AutoMoviePhysicsClearancePreparing.prepare(props);
      return { success: false, value: ok.value, errors: [badPrepError(2)], warnings: [warn] };
    },
  };
  const tracedRefusedWithWarn = traceMotion(
    {
      staging: played.staging,
      schedule: played.schedule,
      motion: played.motion,
      statement: played.numberOf("apart"),
      measure: 0,
      interval: { start: 0, end: 1 },
      tolerance: 0.01,
    },
    warnedRefusalContext,
  );
  assert.equal(tracedRefusedWithWarn.success, false);
  assert.equal(tracedRefusedWithWarn.value, null);
  assert.deepEqual(
    tracedRefusedWithWarn.errors.map((f) => [f.producer, f.kind, f.severity, f.segments]),
    [
      ["AutoMoviePhysicsClearancePreparing.prepare", "range", "error", ["links", 2, "solids", 0]],
      ["AutoMovieKinematicsMotionMeasuring.trace", "missing", "error", ["measure"]],
    ],
  );
  assert.deepEqual(
    tracedRefusedWithWarn.warnings?.map((f) => [f.producer, f.kind, f.severity]),
    [["AutoMoviePhysicsClearancePreparing.prepare", "undecided", "warning"]],
  );
});
