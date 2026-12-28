import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stagedFinding } from "../staged-motion/stagedFinding";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createContext } from "./createContext";
import { measureMotion } from "./measureMotion";
import { sourceSolids } from "./sourceSolids";
import { traceMotion } from "./traceMotion";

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
