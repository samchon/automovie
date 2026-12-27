import type { IAutoMovieRig, IAutoMovieStagingReportLimit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { openContext } from "../clearance-measuring/openContext";
import { createContext } from "../motion-measuring/createContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { spanOf } from "../test/trial/spanOf";
import { reportStaging } from "./reportStaging";
import { reportLimits } from "./reportLimits";
import { sourceSwing } from "./sourceSwing";

const FREEDOM = { range: { least: -40, most: 40 }, rest: 0 };

/** Two links on a ball that swings no farther than 40 degrees to any side. */
const ARM: IAutoMovieRig = {
  type: "rig", id: "arm", links: ["mount", "hand"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [{
    id: "ball", parent: "mount", child: "hand", frame: TRIAL_ORIGIN,
    motion: { type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: FREEDOM, y: FREEDOM, twist: FREEDOM },
  }],
};

/**
 * What is told of the swing while it goes out and back once: 35 degrees to both sides at a time, which each of
 * them may do alone.
 *
 * @param handed Whether the check has found the miss in the middle.
 */
function tellSwing(end: number, handed: boolean): readonly IAutoMovieStagingReportLimit[] {
  const out: readonly number[] = [0, (4 * 35) / end, -(4 * 35) / (end * end), 0];
  const { motion, schedule, staging } = playStated({
    end, statements: [], bodies: [{ id: "arm", rig: ARM, fixed: true, values: { "ball.x": out, "ball.y": out } }],
  });
  const found: AutoMovieKinematicsBaseChecking.IViolation = {
    of: { type: "limit", body: "arm", part: "ball", field: "swing", limit: { value: 1, unit: "share" } },
    statement: -1, bodies: Int32Array.of(0), interval: { start: 0.4 * end, end: 0.6 * end }, worst: end / 2, remains: { value: 0.5, unit: "share" },
  };
  return reportLimits({
    context: openContext({ staging, schedule, pieces: viewPieces(staging, motion) }),
    reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })), masses: [], wanted: [], held: [],
  }, { untested: [], violations: handed ? [found] : [] }, false).filter(({ limit: { field } }) => field === "swing");
}

test("curve interval witnesses keep a rounded peak out of the ordered limit report", () => {
  const start: number = 9_007_199_254_740_992;
  const interval = { start, end: start + 2 };
  const rig = drawChain("pair", [
    { length: 1, freedom: { rest: 1, range: { least: 0.25, most: 2 } } },
    { length: 0.5, direction: { x: 0, y: 1, z: 0 } },
    { length: 0.25, direction: { x: 0, y: 0, z: 1 } },
  ]);
  const played = playStated({
    end: 2, statements: [],
    bodies: [{ id: "axis", rig, fixed: true, values: { "joint-1": [1, -2, 1] } }],
  });
  const { staging, motion } = played;
  const context = createContext({ ...played, motion: {
    ...motion, interval,
    curves: motion.curves.map((one) => ({ ...one, times: Float64Array.of(start, interval.end) })),
    bodies: motion.bodies.map((one) => ({
      // Declaration checks the initial pose. Only the played motion exceeds the second joint's range.
      ...one, still: one.still.map((value, index) => index === 1 ? 175 : value),
      exists: [interval], placements: one.placements.map((placement) => ({ ...placement, interval })),
    })),
    orders: motion.orders.map((one) => ({ ...one, interval })),
  } }, null);
  const hidden: AutoMovieKinematicsBaseChecking.IViolation = {
    of: { type: "limit", body: "axis", part: "joint-1", field: "range", limit: { value: 0.25, unit: "deg" } },
    statement: -1, bodies: Int32Array.of(0), interval, worst: start, remains: { value: -0.25, unit: "deg" },
  };
  const other: AutoMovieKinematicsBaseChecking.IViolation = {
    ...hidden,
    of: { type: "limit", body: "axis", part: "joint-3", field: "support", limit: { value: 0, unit: "m" } },
    remains: { value: -0.125, unit: "m" },
  };
  const limits = reportLimits({
    context, reads: acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })),
    masses: [], wanted: [], held: [],
  }, { untested: [], violations: [other, hidden] }, false);
  assert.deepEqual(limits.map(({ limit, answer }) => [limit.part, answer.outcome.type, answer.worst]), [
    ["joint-1", "undecided", null],
    ["joint-2", "nearest", start],
    ["joint-3", "nearest", start],
  ]);
  const second = limits[1]!.answer.outcome;
  assert.ok(second.type === "nearest" && second.remains.value === 5);
  const first = limits[0]!.answer.outcome;
  assert.ok(first.type === "undecided" && first.local?.extreme?.[2] === 0);
});

test("a miss that the check has found is told where the reading decides nothing", (): void => {
  // The whole swing takes one tolerance of time, so only its ends are read.
  const typesOf = (handed: boolean): readonly string[] => tellSwing(0.001, handed).map(({ answer: { outcome } }) => outcome.type).sort();
  assert.deepEqual(typesOf(false), ["undecided"]);
  assert.deepEqual(typesOf(true), ["nearest", "undecided"]);
});

test("a miss that is read has the reading alone", (): void => {
  const told: readonly IAutoMovieStagingReportLimit[] = tellSwing(1, true);
  assert.deepEqual(told, tellSwing(1, false));
  assert.deepEqual(told.map(({ answer: { outcome } }) => outcome.type), ["nearest"]);
});

test("curve interval witnesses keep each half-angle through an unwriteable change of swing side", () => {
  const start = 9_007_199_254_740_992;
  const interval = { start, end: start + 2 };
  const played = playStated({
    end: 2, statements: [],
    bodies: [{ id: "arm", rig: ARM, fixed: true, values: { "ball.x": [-0.5, 1] } }],
  });
  const context = createContext({ ...played, motion: {
    ...played.motion, interval,
    curves: played.motion.curves.map((curve) => ({ ...curve, times: Float64Array.of(start, interval.end) })),
    bodies: played.motion.bodies.map((body) => ({ ...body, exists: [interval] })),
  } }, null);
  const source = sourceSwing(context, 0, [{ coordinate: 0, range: { least: -0.25, most: 10 } }], interval);
  const result = source.enclose(start, interval.end, null);
  assert.ok(result.type === "range");
  assert.equal(result.first, 4);
  assert.equal(result.last, 0.15 * 0.15);
  assert.ok(result.most >= 4 && result.least <= 0);
});

test("curve interval witnesses preserve the undecided statement and a correction with no finite magnitude", () => {
  const base = baseOf("initial", "arm", spanOf(atMoment("start"), atMoment("last")),
    ["start", "last"].map((id) => ({
      at: atMoment(id), values: [{ of: "joint-1", axis: "turn", value: 0 }],
    })));
  const played = playStated({
    end: 2, statements: [base],
    bodies: [{ id: "arm", fixed: true, rig: drawChain("arm", [{ length: 1 }]), values: { "joint-1": [0, 1] } }],
  });
  const { motion, staging } = played;
  const index = motion.bodies[0]!.coordinates[0]!;
  const at = (value: number) => ({
    ...motion, curves: motion.curves.map((one, i) => index !== i ? one : {
      ...one, coefficients: Float64Array.of(value, 0, 0, 0),
    }),
  });
  const number = played.numberOf("initial");
  const local = {
    start: 0, duration: 2, side: "least", signs: [1, 1, 1],
    crossings: [{ start: 0.5, end: 0.5, after: -1, count: 1 }, { start: 1.5, end: 1.5, after: 1, count: 1 }],
    extreme: [1, -0.25, 0],
  } as const;
  const report = acceptStaged(reportStaging({
    ...played, staging: { ...staging, staging: { ...staging.staging, report: ["corrections"] } },
    motion: at(Number.MAX_VALUE), laid: at(-Number.MAX_VALUE), assumed: [], rounds: [], held: [], masses: [],
    untested: [{
      of: { type: "statement", statement: staging.statements[number]!.address },
      interval: motion.interval, local, missing: "No interior second.",
    }],
  }));
  const [answer] = report.statements[number]!.answers;
  assert.ok(answer && answer.outcome.type === "undecided" && answer.worst === null);
  assert.deepEqual(answer.outcome.local, local);
  assert.deepEqual(report.corrections?.map(({ most, worst }) => [most, worst]), [[null, null]]);
});
