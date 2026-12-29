import type { AutoMovieStagingReportPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { reportPlayed } from "../staging-playing/reportPlayed";
import { tellMissed } from "../staging-playing/tellMissed";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { partedLoad } from "../test/partedLoad";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { spanOf } from "../test/trial/spanOf";
import type { ICorrectionFacts } from "./ICorrectionFacts";
import { reportStaging } from "./reportStaging";

function sampled(
  played: Pick<playStated.IPlayed, "motion" | "staging" | "schedule">,
  report: readonly AutoMovieStagingReportPart[],
) {
  const staging = { ...played.staging, staging: { ...played.staging.staging, report } };
  const result = acceptStaged(AutoMovieKinematicsStagingReporting.report({
    staging, schedule: played.schedule, motion: played.motion,
    laid: null, assumed: [], untested: [], rounds: [], held: [], masses: [],
  }));
  return { result, findings: tellMissed({ staging, report: result }).filter((f) => f.segments[0] === "report") };
}

test.each([8, 16])("rig motion audit only evaluates requested sides at %i Hz", (rate) => {
  const played = playStated({
    end: 1, statements: [],
    bodies: [{ id: "arm", rig: drawChain("arm", [{ length: 1, freedom: { range: null } }]), fixed: true, values: { "joint-1": [0, 1, -1] } }],
  });
  let evaluations = 0;
  const curves = played.motion.curves.slice();
  const number = played.motion.bodies[0]!.coordinates[0]!;
  const curve = curves[number]!;
  // A single piece has no interior seam. Each Horner evaluation reads its cubic term once.
  curves[number] = { ...curve, coefficients: new Proxy(curve.coefficients, {
    get(array, key) {
      if (key === "3") ++evaluations;
      return Reflect.get(array, key, array);
    },
  }) };
  const source = { ...played, motion: { ...played.motion, curves } };
  const request = {
    type: "coordinate-sampling" as const, coordinate: { body: "arm", of: "joint-1" },
    seconds: Array.from({ length: rate + 1 }, (_, i) => i / rate), sampleRate: rate,
    drift: { substeps: 1 },
    jerk: { minHz: 1, maxHz: 2, window: "rectangular" as const, maxWindowSeconds: 1 },
  };
  assert.equal(sampled(source, []).result.samples, undefined);
  assert.equal(sampled(source, ["near"]).result.samples, undefined);
  assert.equal(evaluations, 0);
  // A real limit still needs extrema even without a sample request.
  const bounded = playStated({
    end: 1, statements: [],
    bodies: [{
      id: "arm", fixed: true, values: { "joint-1": [0, 1, -1] },
      rig: drawChain("arm", [{ length: 1, freedom: { range: { least: -1, most: 0.1 } } }]),
    }],
  });
  const checked = sampled({ ...bounded, motion: { ...bounded.motion, curves } }, []);
  assert.ok(evaluations > 0);
  assert.ok(checked.result.limits.length > 0);
  const counts: number[] = [];
  for (const substeps of [1, 3, 1]) {
    const before = evaluations;
    request.drift.substeps = substeps;
    const { result, findings } = sampled(source, [request, "near", request]);
    assert.deepEqual(findings, []);
    assert.deepEqual(result.samples?.map((row) =>
      [row.request, row.drift?.evaluatedSubframes, row.drift?.maxDrift, row.jerk?.totalRms]),
    [0, 2].map((i) => [i, substeps * rate, 1 / (4 * rate * rate), 0]));
    counts.push(evaluations - before);
  }
  // Under point evaluation the two consumers need the same frame ends and
  // the drift needs each interior point. No second pass over either grid.
  assert.deepEqual(counts, [2 * rate + 1, 4 * rate + 1, 2 * rate + 1]);
});

for (const rate of [8, 16])
  test(`rig motion audit splits the quadratic at impact at ${rate} Hz`, () => {
    const played = playStated({
      end: 2, statements: [],
      bodies: [{ id: "arm", rig: drawChain("arm", [{ length: 1 }]), fixed: true, values: { "joint-1": [0, 1, -1] } }],
    });
    const motion = { ...played.motion, events: [{
      second: 1, statement: { path: ["touch"], passes: [] }, kind: "impact" as const,
      bodies: Int32Array.of(0), relation: -1, normal: null, point: null, impulse: null, speed: null,
    }] };
    const request = {
      type: "coordinate-sampling" as const, coordinate: { body: "arm", of: "joint-1" },
      seconds: Array.from({ length: 2 * rate + 1 }, (_, i) => i / rate), sampleRate: rate,
      drift: { substeps: 1 },
    };
    const source = { ...played, motion };
    assert.equal(sampled(source, []).result.samples, undefined);
    const { result, findings } = sampled(source, ["near", request, {
      ...request, jerk: { minHz: 1, maxHz: rate, window: "hann", maxWindowSeconds: 1 },
    }, { ...request, coordinate: { body: "arm", of: "missing" } }]);
    const d = 1 / (4 * rate * rate);
    assert.deepEqual(result.samples?.filter((row) => row.request === 1), [0, 1].map((start) => ({
      request: 1, start, end: start + 1,
      drift: { maxDrift: d, rmsDrift: d, worstSecond: start + 0.5 / rate, evaluatedSubframes: rate },
    })));
    assert.deepEqual(findings.map((f) => [f.kind, f.severity, f.segments]), [2, 2, 3].map((i) =>
      ["unsupported", "warning", ["report", i]]));
    assert.equal(result.statements.length, played.staging.statements.length);
  });

for (const count of [8, 16])
  test(`rig motion audit separates a final held jump after ${count} passes`, () => {
    const played = playStated({
      end: 2, statements: [],
      bodies: [{ id: "arm", rig: drawChain("arm", [{ length: 1 }]), fixed: true, values: { "joint-1": [0, 0] } }],
    });
    const curves = played.motion.curves.slice();
    const index = played.motion.bodies[0]!.coordinates[0]!;
    curves[index] = {
      ...curves[index]!, times: Float64Array.of(0, 1 / count), terminal: Float64Array.of(8),
      repeats: { count, rise: Float64Array.of(0) },
    };
    const { result, findings } = sampled({ ...played, motion: { ...played.motion, curves } }, [{
      type: "coordinate-sampling", coordinate: { body: "arm", of: "joint-1" },
      seconds: Array.from({ length: 65 }, (_, i) => i / 32), sampleRate: 32,
      drift: { substeps: 1 }, jerk: { minHz: 2, maxHz: 8, maxWindowSeconds: 1, window: "rectangular" },
    }]);
    assert.deepEqual(findings, []);
    assert.deepEqual(result.samples?.map((s) => [s.start, s.end, s.drift?.maxDrift, s.jerk?.correctedBandRms]),
      [[0, 1, 0, 0], [1, 2, 0, 0]]);
  });

test("rig motion audit keeps the two inward limits at an unmarked step", () => {
  const played = playStated({
    end: 2, statements: [],
    bodies: [{ id: "arm", rig: drawChain("arm", [{ length: 1 }]), fixed: true, values: { "joint-1": [0, 1] } }],
  });
  const curves = played.motion.curves.slice();
  const number = played.motion.bodies[0]!.coordinates[0]!;
  curves[number] = {
    ...curves[number]!, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(0, 1, 0, 0, 8, 1, 0, 0),
  };
  const { result, findings } = sampled({ ...played, motion: { ...played.motion, curves } }, [{
    type: "coordinate-sampling", coordinate: { body: "arm", of: "joint-1" },
    seconds: Array.from({ length: 65 }, (_, i) => i / 32), sampleRate: 32,
    drift: { substeps: 3 }, jerk: { minHz: 2, maxHz: 8, maxWindowSeconds: 1, window: "rectangular" },
  }]);
  assert.deepEqual(findings, []);
  assert.deepEqual(result.samples?.map((s) => [s.start, s.end, s.drift?.maxDrift, s.jerk?.correctedBandRms]),
    [[0, 1, 0, 0], [1, 2, 0, 0]]);
});

test("rig motion audit reports missing contact even on the standing path", () => {
  const { staging, motion, schedule } = playStated({ end: 1, statements: [], bodies: [] });
  const { findings } = reportPlayed(bindPasses(), {
    motion, findings: [], reportBasis: {
      type: "standing", schedule, staging: { ...staging, staging: { ...staging.staging, report: [{
        type: "contact-sampling", statement: 0, seconds: [0, 1], maxDistance: 0,
      }] } },
    },
  });
  assert.deepEqual(findings.map((f) => [f.kind, f.severity, f.segments]), [["unsupported", "warning", ["report", 0]]]);
});

test("rig motion audit flags only material slip across a placement handover", () => {
  const played = partedLoad();
  const { motion, staging } = played;
  const statement = staging.statements.findIndex((one) => one.statement.type === "relation");
  for (const speed of [0, 0.5]) {
    const curves = motion.curves.slice();
    for (const [body, rate] of [[0, 1], [1, 1 + speed]] as const) {
      const place = motion.bodies[body]!.placements[0]!.place;
      const curve = curves[place]!;
      const coefficients = curve.coefficients.slice();
      coefficients[1] = rate;
      curves[place] = { ...curve, coefficients };
    }
    const { result, findings } = sampled({ ...played, motion: { ...motion, curves } }, [{
      type: "contact-sampling", statement, seconds: [0, 0.25, 0.5, 0.75, 1], maxDistance: 0.125,
    }]);
    assert.deepEqual(result.samples?.map((s) => [s.start, s.end, s.distance, s.peakSpeed]),
      [[0, 0.5, speed / 2, speed], [0.5, 1, speed / 2, speed]]);
    assert.deepEqual(findings.map((f) => f.value), speed ? [0.25, 0.25] : []);
  }
});

test.each([[4, false], [8, false], [4, true], [8, true]] as const)(
  "growth reuses partial cells without comparing unrelated spans among %i pieces, root %s", (size, root) => {
    const base = baseOf("move", "arm", spanOf(atMoment("first"), atMoment("third")),
      ["first", "third"].map((id) => ({
        at: atMoment(id), values: [{ of: "joint-1", axis: "turn", value: 0 }],
      })));
    const rig = drawChain("arm", [{ length: 1 }]);
    const write = (distance: number) => playStated({
      end: size, instants: { first: 1, third: 3 }, statements: [base],
      bodies: [{ id: "arm", rig, place: [distance, 0, 0], values: { "joint-1": [0] } }],
    });
    const laid = write(0).motion;
    const played = write(root ? 1 : 0);
    const body = played.motion.bodies[0]!;
    const curves = played.motion.curves.slice();
    if (!root) curves[body.coordinates[0]!] = {
      kind: "scalar", width: 1, times: Float64Array.from({ length: size + 1 }, (_, i) => i),
      coefficients: Float64Array.from({ length: 4 * size }, (_, i) => i % 4 === 0 ? 2 : 0),
    };
    const motion = { ...played.motion, curves, bodies: root ? [{
      ...body, exists: Array.from({ length: size }, (_, i) => ({ start: i, end: i + 0.75 })),
    }] : [body] };
    const run = (detailed: boolean, previousCorrections?: ICorrectionFacts) => {
      let facts: ICorrectionFacts | undefined;
      const report = acceptStaged(AutoMovieKinematicsStagingReporting.report({
        ...played, motion, laid, assumed: [], untested: [], rounds: [], held: [], masses: [],
        staging: { ...played.staging, staging: { ...played.staging.staging, report: detailed ? ["corrections"] : [] } },
        ...(previousCorrections && { previousCorrections }),
        onCorrections: (one) => { facts = one; },
      }));
      assert.ok(facts);
      assert.deepEqual(report.statements[played.numberOf("move")]!.assumed.filter(({ type }) => type === "growth"),
        [{ type: "growth" }]);
      return { facts, report };
    };
    const partial = run(false);
    const full = run(true, partial.facts);
    assert.deepEqual(full.report, run(true).report);
    assert.equal(full.report.corrections?.length, root ? size : 1);
    assert.equal(root ? full.facts.roots.size : full.facts.cells.size, size);
    assert.equal(root ? partial.facts.roots.size : partial.facts.cells.size, 1);
    assert.equal(root ? partial.facts.cells.size : partial.facts.roots.size, 0);
    assert.deepEqual(run(false, full.facts).report, partial.report);
  },
);

test.each([4, 8])("stop growth checks only on decisive proof across %i joints", (size) => {
  const rig = drawChain("arm", Array.from({ length: size }, () => ({ length: 1 })));
  const base = baseOf("initial", "arm", spanOf(atMoment("start"), atMoment("last")),
    ["start", "last"].map((id) => ({
      at: atMoment(id), values: [{ of: "joint-1", axis: "turn", value: 0 }],
    })));
  const write = (start: number) => playStated({
    end: 2, statements: [base],
    bodies: [{ id: "arm", fixed: true, rig, values: Object.fromEntries(
      Array.from({ length: size }, (_, i) => ["joint-" + (i + 1), [0, i >= start ? i + 1 : 0]]),
    ) }],
  });
  const laid = write(size).motion;
  for (const start of [0, size - 1, size, 0]) {
    const played = write(start);
    const run = (detailed: boolean) => {
      let cells = 0;
      const report = acceptStaged(AutoMovieKinematicsStagingReporting.report({
        ...played, laid, assumed: [], untested: [], rounds: [], held: [], masses: [],
        staging: {
          ...played.staging,
          staging: { ...played.staging.staging, report: detailed ? ["corrections"] : [] },
        },
        onCorrections: (facts) => { cells = facts.cells.size; },
      }));
      const growth = report.statements[played.numberOf("initial")]!.assumed.filter(({ type }) => type === "growth");
      assert.deepEqual(growth, start < size ? [{ type: "growth" }] : []);
      if (detailed) assert.equal(report.corrections?.length, size - start);
      else assert.equal(report.corrections, null);
      return cells;
    };
    assert.equal(run(true), size - start);
    assert.ok(run(false) <= 1, "one changed cell proves the only base changed");
  }
});

test("growth is a decision even without a detailed report of corrections", () => {
  const rig = drawChain("arm", [{ length: 1 }]);
  const base = baseOf("initial", "arm", spanOf(atMoment("start"), atMoment("last")),
    ["start", "last"].map((id) => ({
      at: atMoment(id), values: [{ of: "joint-1", axis: "turn", value: 0 }],
    })));
  const write = (rate: number) => playStated({
    end: 2, statements: [base],
    bodies: [{ id: "arm", fixed: true, rig, values: { "joint-1": [0, rate] } }],
  });
  const laid = write(0).motion;
  for (const rate of [0, 1]) {
    const played = write(rate);
    for (const detailed of [false, true]) {
      const report = acceptStaged(reportStaging({
        ...played,
        staging: {
          ...played.staging,
          staging: { ...played.staging.staging, report: detailed ? ["corrections"] : [] },
        },
        laid, assumed: [], untested: [], rounds: [], held: [], masses: [],
      }));
      const own = report.statements[played.numberOf("initial")]!;
      assert.deepEqual(own.assumed.filter(({ type }) => type === "growth"), rate ? [{ type: "growth" }] : []);
      if (detailed) assert.equal(report.corrections?.length, rate ? 1 : 0);
      else assert.equal(report.corrections, null);
    }
  }
});

test("each handed decision is read once and stays with its own instant", () => {
  for (const size of [32, 64]) {
    const played = playStated({
      end: size, bodies: [], statements: [],
      instants: Object.fromEntries(Array.from({ length: size - 1 }, (_, i) => ["at" + i, i + 1])),
    });
    let reads = 0;
    const assumed = played.staging.statements.flatMap((_, number) => number % 2 ? [{
      get statement() {
        ++reads;
        return number;
      },
      what: { type: "duration" as const },
    }] : []).reverse();
    const report = acceptStaged(reportStaging({
      ...played, laid: null, assumed, untested: [], rounds: [], held: [], masses: [],
    }));
    assert.equal(reads, assumed.length);
    for (const [number, entry] of report.statements.entries())
      assert.deepEqual(entry.assumed, number % 2 ? [{ type: "duration" }] : []);
  }
});

test("rig motion audit retains measurable coordinate stretches around a middle unread or existence gap without bridging", () => {
  const played = playStated({
    end: 2,
    statements: [],
    bodies: [{ id: "arm", rig: drawChain("arm", [{ length: 1 }]), fixed: true, values: { "joint-1": [0, 1] } }],
  });
  const number = played.motion.bodies[0]!.coordinates[0]!;
  // Piece [0, 0.75]: x(t) = t (linear, 0 drift); piece [0.75, 1.25]: jump to 10; piece [1.25, 2]: x(t) = 20 - t (linear, 0 drift).
  const curves = played.motion.curves.slice();
  curves[number] = {
    ...curves[number]!,
    times: Float64Array.of(0, 0.75, 1.25, 2),
    coefficients: Float64Array.of(
      0, 1, 0, 0,
      10, 0, 0, 0,
      18.75, -1, 0, 0,
    ),
  };
  const seconds = Array.from({ length: 65 }, (_, i) => i / 32);
  const request = {
    type: "coordinate-sampling" as const,
    coordinate: { body: "arm", of: "joint-1" },
    seconds,
    sampleRate: 32,
    drift: { substeps: 1 },
    jerk: { minHz: 2, maxHz: 8, maxWindowSeconds: 1, window: "rectangular" as const },
  };

  // 1. Middle unread gap [0.75, 1.25]: retain [0, 0.75] and [1.25, 2] with zero drift/jerk and one unavailable gap row.
  const unreadMotion = {
    ...played.motion,
    curves,
    unread: [{ body: 0, interval: { start: 0.75, end: 1.25 }, root: false, coordinates: Int32Array.of(0) }],
  };
  const unreadRun = sampled({ ...played, motion: unreadMotion }, [request]);
  assert.deepEqual(
    unreadRun.result.samples?.map((s) => [s.start, s.end, s.drift?.maxDrift, s.reason !== undefined]),
    [[0, 0.75, 0, false], [0.75, 1.25, undefined, true], [1.25, 2, 0, false]],
  );
  assert.equal(unreadRun.findings.length, 1);
  assert.match(unreadRun.findings[0]!.reason, /0\.75 s to 1\.25 s/);

  // 2. Middle existence gap ([0, 0.75] and [1.25, 2]): same split with inward sides, never bridged.
  const splitExists = {
    ...played.motion,
    curves,
    bodies: played.motion.bodies.map((body, idx) =>
      idx === 0 ? { ...body, exists: [{ start: 0, end: 0.75 }, { start: 1.25, end: 2 }] } : body),
  };
  const existsRun = sampled({ ...played, motion: splitExists }, [request]);
  assert.deepEqual(
    existsRun.result.samples?.map((s) => [s.start, s.end, s.drift?.maxDrift, s.reason !== undefined]),
    [[0, 0.75, 0, false], [0.75, 1.25, undefined, true], [1.25, 2, 0, false]],
  );

  // 3. Completely absent coordinate returns a single unavailable row with no measurements.
  const absentMotion = {
    ...played.motion,
    curves,
    bodies: played.motion.bodies.map((body, idx) => (idx === 0 ? { ...body, exists: [] } : body)),
  };
  const absentRun = sampled({ ...played, motion: absentMotion }, [request]);
  assert.deepEqual(
    absentRun.result.samples?.map((s) => [s.start, s.end, s.drift, s.jerk, s.reason !== undefined]),
    [[0, 2, undefined, undefined, true]],
  );
});
