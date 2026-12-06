import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { auditStanceMotion } from "../../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
