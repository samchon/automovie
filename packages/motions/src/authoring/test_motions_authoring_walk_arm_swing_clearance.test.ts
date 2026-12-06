import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Walk carriage and kept clearances are prepared before display.
 *
 * Scenarios:
 *
 * 1. A straight walk with a 24 degree carriage limit keeps both hands clear
 *    of the thighs at each sampled second. A negative cap refuses on the key.
 * 2. A stationary head clearance reads the wall during preparation. Repeated
 *    and reversed reads within the window, including at 1 s, preserve the
 *    fitted head aim within 0.5 degrees and make zero further wall reads.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the angle cap, clearance, refusal and sampling order.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a walk and a kept joint track through the public evaluator and clearance query on a stored body.
 * @evidence contracts/development/testing.md#independent-expectations The hand gap is a signed distance, the wall reader counts accesses, and the stationary fit gives the same aim at each second.
 */
export async function test_motions_authoring_walk_arm_swing_clearance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const walk = motionActionContext(body, { to: { x: 0, y: 0, z: 1.5 } });
  function prepareWalk(value: number): IAutoMovieMotionHumanPrepared {
    const override = AutoMovieMotionHumanDefaults.override(walk, {
      overrides: [
        { key: "clearance.armSwing", value, citation: "walk fixture" },
      ],
    });
    return AutoMovieMotionHumanGait.walk({
      ...AutoMovieMotionHumanAuthoring.over(walk, [override]),
      params: walk.params,
    });
  }
  const cap: number = 24;
  const walked: IAutoMovieMotionHumanPrepared = prepareWalk(cap);
  TestValidator.predicate(
    "the walk reports the authored cap it used",
    walked.defaults.some(
      ({ key, value, overridden }): boolean =>
        key === "clearance.armSwing" && value === cap && overridden,
    ),
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, walked);
  const gaps: ReturnType<typeof AutoMovieMotionHumanClearance.prepareQuery> =
    AutoMovieMotionHumanClearance.prepareQuery(walk, {
      parts: ["leftHand", "rightHand"],
      subjects: [{ type: "own", bones: ["leftUpperLeg", "rightUpperLeg"] }],
    });
  const frames: number = Math.ceil(30 * walked.end);
  const seconds: number[] = Array.from(
    { length: frames + 1 },
    (_, index): number => Math.min(index / 30, walked.end),
  );
  for (const t of seconds) {
    const hands = gaps(read(t, [], undefined, walk.entry.posture), t);
    TestValidator.predicate(
      `both hands clear the thighs at ${t} s`,
      hands.length === 2 &&
        hands.every(
          ({ distance }): boolean =>
            distance >= -AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
    );
  }
  const failure: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => prepareWalk(-1),
  );
  TestValidator.predicate(
    "a negative cap refuses on clearance.armSwing during preparation",
    failure?.kind === "parameter" && failure.axis === "clearance.armSwing",
  );

  const standing: IAutoMovieMotionHumanPosture = walk.entry.posture;
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones(["head"]);
  const head = (posture: IAutoMovieMotionHumanPosture) =>
    bones.map(display(posture))[AutoMovieEngineBoneIndex.head]!;
  const near: number = head(standing).worldPosition.z + 0.15;
  let wallReads: number = 0;
  const wall: IAutoMovieMotionHumanObstacle = {
    subject: "wall",
    footprint: [
      { x: -1, y: 0, z: near },
      { x: 1, y: 0, z: near },
      { x: 1, y: 0, z: near + 0.2 },
      { x: -1, y: 0, z: near + 0.2 },
    ],
    bottom: 0,
    top: 3,
    motion: (): IAutoMovieMotionHumanObstacle.IMotionResult => {
      ++wallReads;
      return { position: { x: 0, y: 0, z: 0 }, yaw: 0 };
    },
  };
  const context: IAutoMovieMotionHumanActionContext = {
    ...walk,
    obstacles: () => [wall],
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "hold", length: 1.25, fixed: true }],
  });
  const query: Pick<IAutoMovieMotionHumanClearance.IQuery, "parts" | "subjects"> = {
    parts: ["head"],
    subjects: [{ type: "obstacles" }],
  };
  const gap = AutoMovieMotionHumanClearance.prepareQuery(context, query);
  const margin: number = gap(standing, 0)[0]!.distance + 0.03;
  const before: number = wallReads;
  const keep = AutoMovieMotionHumanClearance.keep(context, {
    ...query,
    phases,
    start: "start",
    end: "end",
    margin,
  });
  TestValidator.predicate(
    "keep writes only prepared joint tracks",
    keep.tracks.length > 0 && keep.tracks.every(({ type }) => type === "joint"),
  );
  const held: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [keep],
    });
  const readHeld: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, held);
  const prepared: number = wallReads;
  const sample = (t: number): IAutoMovieMotionHumanPosture =>
    readHeld(t, [], undefined, standing);
  const fitted: IAutoMovieQuaternion = head(sample(0)).worldRotation;
  for (const t of [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0])
    TestValidator.predicate(
      `the same stationary head aim at ${t} s`,
      (AutoMovieEngineQuaternion.angle(head(sample(t)).worldRotation, fitted) *
        180) / Math.PI <=
        AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
    );
  TestValidator.predicate(
    "wall reads occur only in preparation",
    prepared > before && wallReads === prepared,
  );
  TestValidator.predicate(
    "the sampled head keeps the fitted gap",
    gap(sample(1), 1)[0]!.distance >=
      margin - AutoMovieEngineFilmTolerance.REFINEMENT,
  );
}
