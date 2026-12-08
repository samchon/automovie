import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { auditStanceMotion } from "../test/motions/auditStanceMotion";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { readHumanMotionVerdicts } from "./readHumanMotionVerdicts";

describe("readHumanMotionVerdicts", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0),
  ).pose;
  // Average men in the quiet stance for 1 s with no actions: a row two
  // metres apart, and two beside it of whom the first walks into the second
  // at 1 m/s from a metre away. Each person's bone reads are counted.
  const crowd = (count: number) => {
    const reads: Map<string, number> = new Map();
    const at = (i: number, t: number): IAutoMovieVector3 =>
      i === 0 ? { x: 1 - t, y: 0, z: -3 } : i === 1 ? { x: 0, y: 0, z: -3 } : { x: 2 * (i - 2), y: 0, z: 0 };
    const performance: IAutoMovieMotionHumanVerdicts.IPerformance = {
      end: 1,
      performers: Array.from({ length: count }, (_: unknown, i: number) => ({ subject: `p${i}`, body })),
      segments: () => [],
      pose: () => () => pose,
      bones: (subject: string): ((t: number) => IAutoMovieResolvedBones) => {
        const i: number = Number(subject.slice(1));
        const read = auditStanceMotion(body, { shift: (t: number) => at(i, t) }).bones(subject);
        return (t: number): IAutoMovieResolvedBones => {
          reads.set(subject, (reads.get(subject) ?? 0) + 1);
          return read(t);
        };
      },
      prop: () => () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
      flights: () => [],
    };
    return { report: readHumanMotionVerdicts(performance, 4), reads };
  };

  test("reads each person as often in a crowd of twelve as in a pair", () => {
    const pair = crowd(2);
    const twelve = crowd(12);
    const each: number = pair.reads.get("p0")!;
    assert.equal(pair.reads.get("p1"), each);
    assert.deepEqual(
      [...twelve.reads.values()],
      Array.from({ length: 12 }, () => each),
    );
  });

  test("finds the partner overlap of the two who meet and none in the row", () => {
    const { report } = crowd(12);
    const partner = report.findings.filter(({ check }) => check === "partner");
    assert.deepEqual(partner.map(({ subject }) => subject), ["p0+p1"]);
    assert.ok(partner[0]!.value > body.measure.chestDepth / 4);
  });

  test("evaluates bones and poses once per shared 24fps grid sample across all checks", () => {
    const boneReads: Map<string, number> = new Map();
    const poseReads: Map<string, number> = new Map();
    const performance: IAutoMovieMotionHumanVerdicts.IPerformance = {
      end: 1,
      performers: [
        { subject: "a", body },
        { subject: "b", body },
      ],
      segments: () => [],
      pose: (subject: string): ((t: number) => IAutoMoviePose) => {
        return (): IAutoMoviePose => {
          poseReads.set(subject, (poseReads.get(subject) ?? 0) + 1);
          return pose;
        };
      },
      bones: (subject: string): ((t: number) => IAutoMovieResolvedBones) => {
        const shift: IAutoMovieVector3 =
          subject === "a" ? { x: 0, y: 0, z: 0 } : { x: 2, y: 0, z: 0 };
        const read = auditStanceMotion(body, { shift: () => shift }).bones(subject);
        return (t: number): IAutoMovieResolvedBones => {
          boneReads.set(subject, (boneReads.get(subject) ?? 0) + 1);
          return read(t);
        };
      },
      prop: () => () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
      flights: () => [],
    };
    const report: IAutoMovieMotionHumanVerdicts.IReport =
      readHumanMotionVerdicts(performance, 24);
    assert.equal(report.clean, true);
    // 1 second at 24fps has 25 shared grid samples [0, 1/24, ..., 1].
    assert.equal(boneReads.get("a"), 25);
    assert.equal(boneReads.get("b"), 25);
    assert.equal(poseReads.get("a"), 25);
    assert.equal(poseReads.get("b"), 25);
  });
});
