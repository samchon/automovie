import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Two performers who look at each other's face at once each see the other
 * through the other's modifier stages before their own look (A3 §2.16d): the
 * performance evaluates a look that reads a partner whose own look reads it
 * back, the reads end, and both gazes land.
 *
 * Two standing performers 2 m apart, the second 0.7 m to the first's left so
 * each must turn to the other, look at each other's face from the start.
 *
 * Scenarios:
 *
 * 1. The take plays: both performers' postures and bones are read at every
 *    tenth of a second over the looks.
 * 2. Once both looks have settled, each performer's eyes point at the other's
 *    displayed face within 3 degrees. The cap leaves out the partner's own
 *    head aim, which moves the face by a few millimetres at 2 m, far inside
 *    3 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two looks at each other, the offset that makes each turn, the play and the landing.
 * @evidence contracts/development/testing.md#behavioral-verification Plans two stock looks at each other in one performance and reads the displayed eye bones and the face site.
 * @evidence contracts/development/testing.md#independent-expectations Each eye's line is its bone's forward axis; the face is where the performance displays the other's face, so a landing within 3 degrees is the look's own aim.
 */
export async function test_motions_perform_mutual_gaze(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const look = (subject: string, partner: string, anchor: string) =>
    AutoMovieMotionHumanChain.subject(subject).play({
      name: "look",
      anchor,
      template: AutoMovieMotionHumanEveryday.look,
      params: {
        target: { kind: "person", subject: partner, region: "face" },
        duration: 1.4,
      },
    });
  const a = look("a", "b", "seeA");
  const b = look("b", "a", "seeB");
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "mutual-gaze",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b",
          body,
          at: { x: 0.7, y: 0, z: 2 },
          yaw: 180,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: a.with(b).node,
    });

  // 1. It plays.
  const readers = ["a", "b"].map((subject) => ({
    posture: performance.posture(subject),
    bones: performance.bones(subject),
  }));
  let read: number = 0;
  for (let tenth: number = 0; tenth <= 14; ++tenth)
    for (const { posture, bones } of readers) {
      posture(tenth / 10);
      bones(tenth / 10);
      ++read;
    }
  TestValidator.predicate("the take plays", read === 30);

  // 2. Both gazes land.
  const settled: number = Math.max(
    performance.time({ of: "seeA", event: "settled" }),
    performance.time({ of: "seeB", event: "settled" }),
  );
  const [aBones, bBones] = readers.map(({ bones }) => bones(settled));
  const miss = (bones: IAutoMovieResolvedBones, partner: IAutoMovieResolvedBones): number => {
    // The other's face: its region's point on the bone it rides, posed.
    const region = body.surfaces.regions.face;
    const carrier: IAutoMovieResolvedBone = partner[AutoMovieEngineBoneIndex[region.bone]]!;
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      carrier.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        carrier.worldRotation,
        region.point,
      ),
    );
    let most: number = 0;
    for (const eye of ["leftEye", "rightEye"] as const) {
      const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[eye]]!;
      const line: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        bone.worldRotation,
        { x: 0, y: 0, z: 1 },
      );
      const want: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(face, bone.worldPosition),
      );
      most = Math.max(
        most,
        (Math.acos(
          Math.min(1, Math.max(-1, AutoMovieEngineVector3.dot(line, want))),
        ) *
          180) /
          Math.PI,
      );
    }
    return most;
  };
  TestValidator.predicate(
    "each gaze lands on the other's face",
    miss(aBones!, bBones!) < MISS && miss(bBones!, aBones!) < MISS,
  );
}

/** How far each gaze may miss the other's face, degrees. */
const MISS: number = 3;
