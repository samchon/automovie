import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanCourt as Court,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the planted broadcast of a ball from the displayed chest-pass grip.
 *
 * Scenarios:
 * 1. A right-hand stock ball releases on the stroke, with both arms present
 *    and both plants kept, at neutral and half pace.
 * 2. The release origin is read from the posed grip. Its offset centre is
 *    ahead of the shoulders by 0.76 arm lengths, with a fixed recorded aim.
 * 3. In playback the displayed ball centre reaches the aim 0.42 s after
 *    release, before any impact, and repeats after seeking back.
 * 4. The same seed replays the launch. A loose ball is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the planted delivery, release from the displayed grip, timed flight and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare Court.chestPass directly at two paces, resolve its displayed bones and read the released prop through Performance.
 * @evidence contracts/development/testing.md#independent-expectations Entry heel and ball sites pin both soles. The entered rigid hand attachment, authored shoulder-relative reach and world target give separate release and flight expectations.
 */
export async function test_motions_sport_court_chest_pass_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  const params: Court.IChestPass = {
    prop: ball.subject,
    at: { x: 0, y: 1.32, z: 2.2 },
  };
  const [shape] = ball.shapes ?? [];
  if (shape?.kind !== "sphere") throw new Error("Expected a basketball sphere");
  const localCentre: IAutoMovieVector3 = shape.transform.position;
  const entry = motionActionContext(body, params).entry;
  const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "palm",
  )(entry.pose);
  const entryCentre = AutoMovieEngineVector3.addScaled(
    palm.point,
    palm.normal,
    shape.radius,
  );
  const heldFrame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(entryCentre, localCentre),
    rotation: ball.frame.rotation,
  };
  const held: motionActionContext.IOptions = {
    offset: 3,
    seed: "court-pass",
    holds: { right: ball.subject },
    props: [{ ...ball, frame: heldFrame }],
  };
  const beats = [
    ["ready", 0.37],
    ["strokeStart", 0.37],
    ["stroke", 0.61],
    ["strokeEnd", 0.83],
    ["relax", 1.68],
  ] as const;
  const soles = (["heelLeft", "ballLeft", "heelRight", "ballRight"] as const)
    .map((name) => {
      const frame = body.surfaces.sockets[name];
      return {
        name,
        bone: frame.bone,
        index: AutoMovieEngineBoneIndex[frame.bone],
        place: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame),
      };
    });
  const bones = body.poseResolution.prepareBones([
    "rightHand",
    "leftUpperArm",
    "rightUpperArm",
    ...soles.map(({ bone }) => bone),
  ]);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function wrist(shown: IAutoMovieResolvedBones): IAutoMovieRigidTransform {
    const hand = shown[AutoMovieEngineBoneIndex.rightHand]!;
    return { position: hand.worldPosition, rotation: hand.worldRotation };
  }
  for (const pace of [1, 0.5]) {
    const context = motionActionContext(
      body,
      { ...params, manner: { pace } },
      held,
    );
    const plan: IAutoMovieMotionHumanPrepared = Court.chestPass(context);
    TestValidator.equals("decisive stroke", plan.decisive, "stroke");
    TestValidator.equals(
      "pass event order",
      plan.events.map(({ name }) => name),
      [...beats.map(([name]) => name), "gazeOn", "settled"],
    );
    for (const [index, [name, time]] of beats.entries())
      TestValidator.predicate(
        name,
        nclose(plan.events[index]!.time, time / pace, 1e-9),
      );
    TestValidator.predicate(
      "recovery end",
      nclose(plan.end, 2.02 / pace, 1e-9),
    );
    TestValidator.equals(
      "both arms deliver",
      plan.tracks.flatMap((track) =>
        track.type === "limb" && track.limb.endsWith("Arm") ? [track.limb] : [],
      ),
      ["leftArm", "rightArm"],
    );
    TestValidator.equals(
      "catch cut opens on release",
      plan.interrupts.stageCatch?.[0]?.window,
      { start: "stroke", end: 1 },
    );

    const grips = plan.contacts.filter(({ kind }) => kind === "grip");
    TestValidator.equals(
      "only the entered hand carries the ball",
      grips.map(({ part }) => part),
      ["rightHand"],
    );
    TestValidator.predicate(
      "grip closes its window on release",
      nclose(grips[0]!.end * plan.end, 0.61 / pace, 1e-9),
    );
    TestValidator.equals(
      "one released ball",
      plan.launches.map(({ prop }) => prop),
      [ball.subject],
    );
    const launch: IAutoMovieMotionPropLaunch = plan.launches[0]!;
    if (launch.sphere === undefined) throw new Error("Expected spherical flight");
    TestValidator.predicate(
      "action-local release",
      nclose(launch.time, 0.61 / pace, 1e-9),
    );

    const entered = bones.map(context.entry.pose);
    const attachment = AutoMovieEngineRigidTransform.prepareRelative(
      wrist(entered),
    )(heldFrame);
    const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const inputs = plan.inputs.map(({ target, delay }) => ({
      read: Frame.prepareSample(context, { target }),
      delay: delay ?? 0,
    }));
    function read(t: number): IAutoMovieResolvedBones {
      return bones.map(
        display(
          posture(
            t,
            inputs.map(({ read, delay }) => read(t - delay)),
            undefined,
            context.entry.posture,
          ),
        ),
      );
    }
    const releaseBones = read(launch.time);
    const released = AutoMovieEngineRigidTransform.prepareCompose(
      wrist(releaseBones),
    )(attachment);
    const contacts = soles.map(({ name, index, place }) => ({
      name,
      index,
      place,
      anchor: place(entered[index]!).point,
    }));
    for (const t of [
      0,
      0.185 / pace,
      0.37 / pace,
      launch.time,
      0.83 / pace,
      1.68 / pace,
      1.85 / pace,
      plan.end - Number.EPSILON * plan.end,
    ]) {
      const shown = t === launch.time ? releaseBones : read(t);
      for (const { name, index, place, anchor } of contacts) {
        const gap = AutoMovieEngineVector3.distance(
          place(shown[index]!).point,
          anchor,
        );
        TestValidator.predicate(
          `${name} holds its entered world contact at ${t} s (${gap} m)`,
          gap <= AutoMovieEngineFilmTolerance.SLIP,
        );
      }
    }
    TestValidator.predicate(
      "release starts from the displayed grip",
      vclose(launch.point, released.position, 1e-6),
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      released.rotation,
      launch.sphere.centre,
    );
    const centre: IAutoMovieVector3 = {
      x: launch.point.x + offset.x,
      y: launch.point.y + offset.y,
      z: launch.point.z + offset.z,
    };
    const left = releaseBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    const right = releaseBones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const arm: number = body.measure.upperArm + body.measure.forearm;
    const expectedCentre: IAutoMovieVector3 = {
      x: (left.x + right.x) / 2,
      y: (left.y + right.y) / 2 - 0.25 * arm,
      z: (left.z + right.z) / 2 + 0.76 * arm,
    };
    TestValidator.predicate(
      `the ball centre reaches the forward stroke key at pace ${pace}: ${JSON.stringify(centre)} vs ${JSON.stringify(expectedCentre)}`,
      vclose(centre, expectedCentre, 0.005),
    );
    TestValidator.predicate(
      "the launch carries the fixed aim and flight time to playback",
      launch.aim !== undefined &&
        "duration" in launch.aim &&
        vclose(launch.aim.point, params.at, 1e-9) &&
        nclose(launch.aim.duration, 0.42, 1e-9),
    );
    read(plan.end);
    read(0);
    const replayed = AutoMovieEngineRigidTransform.prepareCompose(
      wrist(read(launch.time)),
    )(attachment);
    TestValidator.predicate(
      "release read is order independent",
      vclose(replayed.position, released.position, 1e-9),
    );
    const repeated = Court.chestPass(context).launches[0]!;
    TestValidator.predicate(
      "the seed replays the launch",
      vclose(repeated.point, launch.point, 1e-9) && vclose(repeated.velocity, launch.velocity, 1e-9),
    );
  }
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "court-pass",
      performers: [
        {
          subject: "passer",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        { ...ball, held: { subject: "passer", side: "right", site: "grip" } },
      ],
      composition: AutoMovieMotionHumanChain.subject("passer").play({
        name: "ballSport",
        anchor: "pass",
        template: Court.chestPass,
        params,
      }).node,
    });
  const releaseTime: number = take.time({ of: "pass", event: "stroke" });
  const arrivalTime: number = releaseTime + 0.42;
  const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
    take.flights(ball.subject)[0];
  TestValidator.predicate(
    "the ball is in its released flight through the aimed instant",
    flight !== undefined &&
      nclose(flight.launch, releaseTime, 1e-9) &&
      arrivalTime < flight.end,
  );
  const displayedBall: (t: number) => IAutoMovieRigidTransform =
    take.prop(ball.subject);
  function displayedCentre(t: number): IAutoMovieVector3 {
    const frame: IAutoMovieRigidTransform = displayedBall(t);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, localCentre),
    );
  }
  const reached: IAutoMovieVector3 = displayedCentre(arrivalTime);
  TestValidator.predicate(
    "the displayed ball centre arrives at the recorded point",
    vclose(reached, params.at, 1e-6),
  );
  displayedCentre(releaseTime);
  TestValidator.predicate(
    "the aimed arrival replays after seeking back to release",
    vclose(displayedCentre(arrivalTime), reached, 1e-9),
  );

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    Court.chestPass(motionActionContext(body, params, { ...held, holds: {} })),
  );
  TestValidator.equals(
    "the adjacent loose ball is refused",
    [refusal?.kind, refusal?.axis],
    ["affordance", "prop"],
  );
}
