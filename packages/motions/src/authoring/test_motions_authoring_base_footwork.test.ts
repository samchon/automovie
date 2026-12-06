import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Read authored footfall times, sole geometry and stance in a box step.
 *
 * Scenarios:
 * 1. Four relative marks make a box step that plants each foot at its
 *    authored landing and holds it there while the other foot travels.
 * 2. At mid-swing the sole clears its starting level by the authored lift.
 *    Reverse-order reads give the same placement, and the whole take is audited.
 * 3. The right heel clears the ground on descent and holds after landing.
 *    The returning left foot joins its planted contact without a jump.
 * 4. The airborne left ankle stays within its unloaded range on the return.
 * 5. Reversed footfalls and a distant footfall refuse at their authored keys.
 */
export async function test_motions_authoring_base_footwork(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const left: IPosePoint = socketAt(body, "left", "ball");
  const leftHeel: IPosePoint = socketAt(body, "left", "heel");
  const leftToe: IPosePoint = socketAt(body, "left", "toe");
  const right: IPosePoint = socketAt(body, "right", "ball");
  const rightHeel: IPosePoint = socketAt(body, "right", "heel");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const leftEntry: IAutoMovieVector3 = left(context.entry.pose);
  const rightEntry: IAutoMovieVector3 = right(context.entry.pose);
  const leftForward: IAutoMovieVector3 = {
    ...leftEntry,
    z: leftEntry.z + 0.12,
  };
  const rightForward: IAutoMovieVector3 = {
    ...rightEntry,
    x: rightEntry.x - 0.07,
    z: rightEntry.z + 0.12,
  };
  const rightBack: IAutoMovieVector3 = { ...rightForward, z: rightEntry.z };
  const footprint: readonly IAutoMovieMotionHumanBase.IFootfall<string>[] = [
    { side: "left", time: "first", target: target(leftForward) },
    { side: "right", time: "second", target: target(rightForward) },
    { side: "left", time: "third", target: target(leftEntry) },
    { side: "right", time: "fourth", target: target(rightBack) },
  ];
  function props(occurrence: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanBase.IFootwork<string> {
    return {
      phases: AutoMovieMotionHumanPhases.sequence(occurrence, {
        phases: [
          { name: "travel", length: 0.75, fixed: true },
          { name: "first", length: 0.75, fixed: true },
          { name: "second", length: 0.75, fixed: true },
          { name: "third", length: 0.75, fixed: true },
          { name: "fourth", length: 0.5, fixed: true },
        ],
      }),
      start: "start",
      end: "fourth",
      steps: footprint,
      lift: LIFT,
    };
  }
  function template(occurrence: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
    const plan: IAutoMovieMotionHumanBase.IFootwork<string> = props(occurrence);
    return AutoMovieMotionHumanAuthoring.prepare(occurrence, {
      phases: plan.phases,
      base: AutoMovieMotionHumanBase.footwork(occurrence, plan),
      parts: [],
    });
  }
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "box-footwork",
    performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
    composition: AutoMovieMotionHumanChain.subject("a").play({ name: "box-footwork", anchor: "steps", template, params: {} }).node,
  });
  const pose: (t: number) => IAutoMoviePose = take.pose("a");
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const marks: readonly IMark[] = [
    { time: 0.75, ball: left, point: leftForward },
    { time: 1.50, ball: right, point: rightForward },
    { time: 2.25, ball: left, point: leftEntry },
    { time: 3.00, ball: right, point: rightBack },
  ];
  for (const [i, mark] of [...marks.entries()].reverse()) {
    TestValidator.predicate(`footfall ${i + 1} lands by its event and stays planted`,
      nclose(take.time({ of: "steps", event: `footfall${i + 1}` }), mark.time, 1e-12) &&
        vclose(mark.ball(pose(mark.time + 0.28)), mark.point, tolerance) &&
        vclose(mark.ball(pose(mark.time)), mark.point, tolerance),
    );
  }
  const between: IAutoMoviePose = pose(0.375);
  const soleHeight = (posed: IAutoMoviePose): number =>
    Math.min(leftHeel(posed).y, left(posed).y, leftToe(posed).y);
  const leftRise: number = soleHeight(between) - soleHeight(context.entry.pose);
  const leftBallRise: number = left(between).y - leftEntry.y;
  const rightDrift: number = AutoMovieEngineVector3.distance(
    right(between),
    rightEntry,
  );
  TestValidator.predicate(
    `only the swinging foot lifts at mid-swing (left sole rise ${leftRise} m, left ball rise ${leftBallRise} m, right ball drift ${rightDrift} m)`,
    nclose(leftRise, LIFT, tolerance) && rightDrift <= tolerance,
  );
  const landingHeel: IAutoMovieVector3 = rightHeel(pose(1.5));
  const descent: number = 17 / 12;
  const nominalRise: number = LIFT * Math.sin(Math.PI * (descent - 0.75) / 0.75);
  TestValidator.predicate("the right heel clears the floor on approach and holds through the left swing",
    rightHeel(pose(descent)).y >= landingHeel.y + nominalRise - tolerance &&
      vclose(rightHeel(pose(23 / 12)), landingHeel, tolerance),
  );
  const returnSwing: IAutoMoviePose = pose(23 / 12);
  const leftAnkle: IAutoMoviePose["joints"][number] | undefined =
    returnSwing.joints.find((joint) => joint.bone === "leftFoot");
  TestValidator.predicate("the returning left foot stays within unloaded dorsiflexion",
    leftAnkle !== undefined &&
      (leftAnkle.flexion ?? 0) <= AutoMovieEngineAnkleDorsiflexion.unloaded + AutoMovieEngineFilmTolerance.RANGE,
  );
  const nearLanding: IAutoMoviePose = pose(2.2495);
  const landed: IAutoMoviePose = pose(2.25);
  TestValidator.predicate("the last fraction of the left swing joins its planted foot",
    vclose(left(nearLanding), left(landed), tolerance) &&
      vclose(leftHeel(nearLanding), leftHeel(landed), tolerance),
  );
  const report: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(take, 24);
  TestValidator.predicate(
    `box step audit ${AutoMovieMotionHumanVerdicts.describe(report)}`,
    report.clean,
  );

  const plan: IAutoMovieMotionHumanBase.IFootwork<string> = props(context);
  TestValidator.equals(
    "reversed footfalls refuse on the offending instant",
    refusal((): unknown =>
      AutoMovieMotionHumanBase.footwork(context, {
        ...plan,
        steps: [footprint[1]!, footprint[0]!],
      }),
    ),
    ["parameter", "steps[1].time"],
  );
  TestValidator.equals(
    "a footfall beyond both legs' reach refuses on the target",
    refusal((): unknown =>
      AutoMovieMotionHumanBase.footwork(context, {
        ...plan,
        steps: [
          {
            ...footprint[0]!,
            target: target({ ...leftForward, x: leftEntry.x + 5 }),
          },
        ],
      }),
    ),
    ["reach", "steps[0].target"],
  );
}

function socketAt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  point: "ball" | "heel" | "toe",
): IPosePoint {
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const name: AutoMovieHumanoidSocket = `${point}${suffix}`;
  const socket = body.surfaces.sockets[name];
  const resolved = body.poseResolution.prepareBones([socket.bone]);
  const index: number = AutoMovieEngineBoneIndex[socket.bone];
  return (pose: IAutoMoviePose): IAutoMovieVector3 => {
    const bones: IAutoMovieResolvedBones = resolved.map(pose);
    return AutoMovieEngineVector3.add(
      bones[index]!.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        bones[index]!.worldRotation,
        socket.point,
      ),
    );
  };
}

function target(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: AutoMovieEngineQuaternion.identity() },
  };
}

function refusal(run: () => unknown): readonly (string | undefined)[] {
  const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    run,
  );
  return [caught?.kind, caught?.axis];
}

type IPosePoint = (pose: IAutoMoviePose) => IAutoMovieVector3;

interface IMark {
  time: number;
  ball(pose: IAutoMoviePose): IAutoMovieVector3;
  point: IAutoMovieVector3;
}

const LIFT: number = 0.035;
