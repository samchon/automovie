import type {
  IAutoMovieMotionHumanAudit,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { HUMAN_MOTION_AUDIT_CHECKS } from "./HUMAN_MOTION_AUDIT_CHECKS";
import { HUMAN_MOTION_AUDIT_LIMITS } from "./HUMAN_MOTION_AUDIT_LIMITS";
import { runHumanMotionAudit } from "./runHumanMotionAudit";

/** A motion that counts how often each instant of the subject's bones is read. */
function counted(source: IAutoMovieMotionHumanAuditMotion): {
  motion: IAutoMovieMotionHumanAuditMotion;
  reads: Map<number, number>;
  factories: string[];
} {
  const reads: Map<number, number> = new Map();
  const factories: string[] = [];
  return {
    reads,
    factories,
    motion: {
      ...source,
      bones: (who: string): ((t: number) => IAutoMovieResolvedBones) => {
        factories.push(who);
        const own: (t: number) => IAutoMovieResolvedBones = source.bones(who);
        return (t: number): IAutoMovieResolvedBones => {
          reads.set(t, (reads.get(t) ?? 0) + 1);
          return own(t);
        };
      },
    },
  };
}

test("reads every check of a still stance clean and each grid instant once", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { motion, reads, factories } = counted(
    auditStanceMotion(body, { duration: 0.75, contacts: auditStanceMotion.plants() }),
  );
  const report: IAutoMovieMotionHumanAudit.IReport = runHumanMotionAudit(motion, "a", body, { rate: 8 });
  assert.deepEqual(report.findings, []);
  for (const check of HUMAN_MOTION_AUDIT_CHECKS) assert.ok(report.measures[check] !== undefined, check);
  // Eight checks share one reader of the subject and one pose per grid instant.
  assert.deepEqual(factories, ["a"]);
  for (const t of readHumanAuditSampleTimes(0, 0.75, 8)) assert.equal(reads.get(t), 1, `t=${t}`);
});

test("finds a planted foot that slides with the limit it passes", async () => {
  // Both feet planted while the body slides 0.06 m/s along -Z: over the 0.75 s
  // take each planted sole travels 45 mm, past the slip limit; nothing else moves.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const report: IAutoMovieMotionHumanAudit.IReport = runHumanMotionAudit(
    auditStanceMotion(body, {
      duration: 0.75,
      contacts: auditStanceMotion.plants(),
      shift: (t: number) => ({ x: 0, y: 0, z: -0.06 * t }),
    }),
    "a",
    body,
    { rate: 8 },
  );
  assert.equal(report.findings.length, 1);
  const finding: IAutoMovieMotionHumanAudit.IFinding = report.findings[0]!;
  assert.equal(finding.check, "slip");
  assert.equal(finding.limit, HUMAN_MOTION_AUDIT_LIMITS.slip);
  assert.ok(Math.abs(finding.value - 0.045) <= 1e-9, `${finding.value}`);
});

test("leaves a check with a null limit unread and keeps the continuity checks it shares", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const sliding: IAutoMovieMotionHumanAuditMotion = auditStanceMotion(body, {
    duration: 0.75,
    contacts: auditStanceMotion.plants(),
    shift: (t: number) => ({ x: 0, y: 0, z: -0.06 * t }),
  });
  const unread: IAutoMovieMotionHumanAudit.IReport = runHumanMotionAudit(sliding, "a", body, {
    rate: 8,
    limits: { slip: null, tangle: null, speed: null },
  });
  assert.deepEqual(unread.findings, []);
  assert.deepEqual(unread.pairs, []);
  assert.equal(unread.measures.slip, undefined);
  assert.equal(unread.measures.tangle, undefined);
  assert.equal(unread.measures.speed, undefined);
  // The jump and reversal readings come from the same continuity pass.
  assert.ok(unread.measures.jump !== undefined);
  assert.ok(unread.measures.reversal !== undefined);
});
