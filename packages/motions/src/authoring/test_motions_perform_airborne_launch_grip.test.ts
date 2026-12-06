import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";

/**
 * A ball held at entry keeps its displayed grip during a root-only arc.
 *
 * Scenarios:
 * 1. An initial right-hand grip requests exact displayed-hand following on a
 *    constant-rate vertical arc with no authored arm or digit tracks before release.
 * 2. The prop stays at the same offset from the displayed wrist and leaves
 *    from that offset at the declared second.
 * 3. An authored post-release finger motion adds to the initial angle without
 *    affecting earlier samples when seeking backwards.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the inherited grip, root-only track and release boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Composes public Flight and Custody commands for a stock ball and reads the actual performance pose and prop.
 * @evidence contracts/development/testing.md#independent-expectations The fitted entry digit, initial wrist-relative ball transform, authored finger offset and release cue determine the expected observations.
 */
export async function test_motions_perform_airborne_launch_grip(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const ball = {
    ...stockCourtBall(),
    held: { subject: "actor", side: "right", site: "grip" } as const,
  };
  const lift: number = 0.1;
  const release: number = 0.12;
  const open: number = 4;
  let entered: number | undefined;
  const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    "actor",
  ).play({
    name: "launch",
    params: {},
    template: (context): IAutoMovieMotionHumanPrepared => {
      entered = digit(context.entry.pose);
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "held", length: release, fixed: true },
          { name: "flight", length: 0.08, fixed: true },
        ],
      });
      const base: IAutoMovieMotionHumanPreparedPart =
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          start: "start",
          end: "end",
          gravity: 0,
          velocity: { x: 0, y: lift, z: 0 },
        });
      const launch: IAutoMovieMotionHumanPreparedPart =
        AutoMovieMotionHumanCustody.launch(
          AutoMovieMotionHumanAuthoring.over(context, [base]),
          {
            phases,
            prop: ball.subject,
            time: "flight",
            sides: ["right"],
            followDisplayedHand: true,
            aim: {
              type: "target",
              duration: 0.25,
              target: {
                type: "world",
                transform: {
                  position: { x: 0, y: 1, z: 1 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            },
          },
        );
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base,
        parts: [
          launch,
          AutoMovieMotionHumanPose.add(context, {
            phases,
            start: "flight",
            end: "end",
            rise: 0.01,
            fall: 0.01,
            peak: 1,
            angles: { rightIndexProximal: [-open, 0, 0] },
          }),
        ],
      });
    },
  });
  const take = new AutoMovieMotionHumanPerformance({
    seed: "airborne-grip",
    performers: [
      {
        subject: "actor",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "elite" },
      },
    ],
    props: [ball],
    composition: chain.node,
  });
  if (entered === undefined || entered <= 0)
    throw new Error("The fitted entry must close the index finger.");
  const flexion: number = entered;
  const pose = take.pose("actor");
  const prop = take.prop(ball.subject);
  const bones = body.poseResolution.prepareBones(["rightHand"]);
  function wrist(shown: IAutoMoviePose): IAutoMovieRigidTransform {
    const hand: IAutoMovieResolvedBone =
      bones.map(shown)[AutoMovieEngineBoneIndex.rightHand]!;
    return { position: hand.worldPosition, rotation: hand.worldRotation };
  }
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(wrist(pose(0)))(prop(0));
  for (const t of [0.16, 0.05, release, 0.1, 0]) {
    const shown: IAutoMoviePose = pose(t);
    TestValidator.predicate(
      `seek ${t} displays the inherited or authored index flexion`,
      nclose(digit(shown), t === 0.16 ? flexion - open : flexion, 1e-9),
    );
    if (t > release) continue;
    const relative: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative(wrist(shown))(prop(t));
    const gap: number = AutoMovieEngineVector3.distance(
      relative.position,
      offset.position,
    );
    TestValidator.predicate(
      `seek ${t} keeps the ball relative to the displayed wrist (gap ${gap} m)`,
      gap <= 1e-9 && qclose(relative.rotation, offset.rotation, 1e-9),
    );
  }
  const receipt = take
    .play(ball.subject)
    .events.find((event) => event.kind === "launch");
  TestValidator.equals(
    "the release remains on its named cue",
    receipt?.time,
    release,
  );
}

function digit(pose: IAutoMoviePose): number {
  return (
    pose.joints.find(({ bone }) => bone === "rightIndexProximal")?.flexion ?? 0
  );
}
