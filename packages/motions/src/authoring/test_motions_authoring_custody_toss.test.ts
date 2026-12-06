import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareReadPreparedVector } from "../internal/prepared-track-sampling/prepareReadPreparedVector";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Carry and release a tennis ball at the underhand toss's authored keys.
 *
 * Scenarios:
 *
 * 1. The displayed hand holds through the wind-up and reaches the release
 *    key with the ball moving at its authored tangent.
 * 2. The prop crosses release continuously into one flight. The arm returns
 *    before the settled tail at the end of the authored clock.
 * 3. Other styles, targeted aims, shared hands, misordered keys and entry
 *    without the ball refuse on their respective typed axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the timed underhand stroke, displayed flight handoff and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Custody.toss and reads its placed contacts, cues, bones and prop without a render.
 * @evidence contracts/development/testing.md#independent-expectations The authored frame and velocity, the minimum-jerk half-stroke and the free-flight equation independently predict the displayed ball.
 */
export async function test_motions_authoring_custody_toss(): Promise<void> {
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "player",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "tennis",
  });
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: {
      position: performer.at,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    held: { subject: "player", side: "right", site: "grip" },
    points: {},
    affordances: model.affordances,
    shapes: model.shapes(),
  };
  const fixture = { seed: "underhand", performers: [performer], props: [ball] };
  const entry: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      ...fixture,
      composition: { type: "sequence", parts: [] },
    },
  );
  const shoulder: IAutoMovieVector3 =
    entry.bones("player")(
      0,
    )[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const params: IParams = {
    point: {
      type: "world",
      transform: {
        position: AutoMovieEngineVector3.add(shoulder, {
          x: -0.1,
          y: -0.24,
          z: 0.34,
        }),
        rotation: entry.prop("ball")(0).rotation,
      },
    },
    velocity: { x: 0, y: 0.75, z: 2 },
  };
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    ...fixture,
    composition: AutoMovieMotionHumanChain.subject("player").play({
      name: "underhand",
      anchor: "underhand",
      template,
      params,
    }).node,
  });
  const segment: IAutoMovieMotionHumanSegment = take.segments("player")[0]!;
  const release: number = 0.4375;
  const back: number = 0.375;
  const recover: number = 0.8125;
  const end: number = 1.25;
  const rounding: number = 1e-9;
  const positionError: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  TestValidator.equals(
    "release and recovery cues",
    segment.motion.events.map(({ name }) => name),
    ["release", "recover"],
  );
  TestValidator.predicate(
    "release and recovery keep their seconds and the settled tail keeps its duration",
    nclose(take.time({ of: "underhand", event: "release" }), release, rounding) &&
      nclose(take.time({ of: "underhand", event: "recover" }), recover, rounding) &&
      nclose(take.end, end, rounding) &&
      nclose(segment.motion.end, end, rounding),
  );
  const grips = segment.motion.contacts.filter(({ kind }) => kind === "grip");
  TestValidator.equals(
    "one right-hand grip",
    grips.map(({ part }) => part),
    ["rightHand"],
  );
  TestValidator.predicate(
    "grip persists from entry up to release",
    nclose(grips[0]!.start, 0, rounding) &&
      nclose(grips[0]!.end * segment.motion.end, release, rounding),
  );
  const flights = take.flights("ball");
  TestValidator.equals("one ball flight", flights.length, 1);
  TestValidator.predicate(
    "flight begins at the release cue with the authored velocity",
    nclose(flights[0]!.launch, release, rounding) &&
      vclose(flights[0]!.published.velocity, params.velocity, rounding),
  );

  const shown = take.prop("ball");
  const origin: IAutoMovieVector3 = params.point.transform.position;
  const windup: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    origin,
    AutoMovieEngineVector3.scale(params.velocity, (release - back) / 1.875),
  );
  TestValidator.predicate(
    "the held ball reaches the authored backswing key",
    vclose(shown(back).position, windup, positionError),
  );
  const near: number = 0.001;
  const before = shown(release - near);
  const released = shown(release);
  const expectedBefore: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    origin,
    AutoMovieEngineVector3.scale(params.velocity, near),
  );
  const hand = take.bones("player");
  const wrist = (t: number): IAutoMovieVector3 =>
    hand(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const arm = segment.motion.tracks.find(
    (track) => track.type === "limb" && track.limb === "rightArm",
  );
  const prepared =
    arm?.type === "limb" ? prepareReadPreparedVector(arm.position) : undefined;
  const steps = {
    keys: arm?.type === "limb" ? arm.position.times : undefined,
    prepared: prepared === undefined
      ? undefined
      : AutoMovieEngineVector3.subtract(
          prepared(release),
          prepared(release - near),
        ),
    wrist: AutoMovieEngineVector3.subtract(
      wrist(release),
      wrist(release - near),
    ),
    ball: AutoMovieEngineVector3.subtract(released.position, before.position),
  };
  TestValidator.predicate(
    `the displayed ball approaches the authored release frame at the stated tangent (lead gap ${AutoMovieEngineVector3.distance(before.position, expectedBefore)} m, release gap ${AutoMovieEngineVector3.distance(released.position, origin)} m, turn ${AutoMovieEngineQuaternion.angle(before.rotation, released.rotation)} rad, steps ${JSON.stringify(steps)})`,
    vclose(before.position, expectedBefore, positionError) &&
      vclose(released.position, origin, positionError) &&
      qclose(before.rotation, released.rotation, 1e-4),
  );
  const after: number = 0.0625;
  TestValidator.predicate(
    "the same displayed ball continues under gravity after release",
    vclose(
      shown(release + after).position,
      {
        x: origin.x + params.velocity.x * after,
        y: origin.y + params.velocity.y * after - 0.5 * 9.80665 * after ** 2,
        z: origin.z + params.velocity.z * after,
      },
      positionError,
    ),
  );
  const initial: IAutoMovieVector3 = hand(
    0,
  )[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  for (const t of [recover, end]) {
    TestValidator.predicate(
      "the arm returns and stays on its entry key",
      vclose(
        hand(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        initial,
        positionError,
      ),
    );
  }
  TestValidator.predicate(
    "the released ball has settled on the floor by the tail",
    vclose(shown(end).position, shown(end - 0.0625).position, positionError),
  );

  const context: IAutoMovieMotionHumanActionContext = segment.context;
  const request: IAutoMovieMotionHumanCustody.IToss<Instant> = tossProps(
    context,
    params,
  );
  const refusals = [
    { patch: { style: undefined }, axis: "style" },
    { patch: { style: "sidearm" }, axis: "style" },
    {
      patch: { aim: { type: "target", target: params.point, duration: 1 } },
      axis: "aim",
    },
    { patch: { sides: ["right", "left"] }, axis: "sides" },
    { patch: { back: "letGo" }, axis: "back" },
  ] satisfies readonly {
    patch: Partial<IAutoMovieMotionHumanCustody.IToss<Instant>>;
    axis: string;
  }[];
  for (const { patch, axis } of refusals) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanCustody.toss(context, { ...request, ...patch }),
    );
    TestValidator.equals(
      axis,
      [refusal?.kind, refusal?.axis],
      ["parameter", axis],
    );
  }
  const empty = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.toss(
      { ...context, entry: { ...context.entry, holds: {} } },
      request,
    ),
  );
  TestValidator.equals(
    "entry custody",
    [empty?.kind, empty?.axis],
    ["affordance", "prop"],
  );
}

type Instant = "lead" | "windup" | "back" | "letGo" | "settle" | "start" | "end";

interface IParams {
  point: IAutoMovieMotionFrameTargetWorld;
  velocity: IAutoMovieVector3;
}

/** Compose the public toss on the entry posture for the displayed witness. */
function template(
  context: IAutoMovieMotionHumanActionContext<IParams>,
): IAutoMovieMotionHumanPrepared {
  const props: IAutoMovieMotionHumanCustody.IToss<Instant> = tossProps(
    context,
    context.params,
  );
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    props,
  );
  const toss: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.toss(
    AutoMovieMotionHumanAuthoring.over(context, [base]),
    props,
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: props.phases,
    base,
    parts: [toss],
    decisive: "release",
  });
}

/** Keep an entry hold and a tail on the same clock as the toss. */
function tossProps(
  context: IAutoMovieMotionHumanActionContext,
  params: IParams,
): IAutoMovieMotionHumanCustody.IToss<Instant> {
  const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(
    context,
    {
      phases: [
        { name: "lead", length: 0.125, fixed: true, event: false },
        { name: "windup", length: 0.25, fixed: true, event: false },
        { name: "back", length: 0.0625, fixed: true, event: false },
        { name: "letGo", length: 0.375, fixed: true, event: false },
        { name: "settle", length: 0.4375, fixed: true, event: false },
      ],
    },
  );
  return {
    phases,
    prop: "ball",
    sides: ["right"],
    style: "underhand",
    aim: { type: "velocity", velocity: params.velocity },
    point: params.point,
    start: "windup",
    back: "back",
    time: "letGo",
    end: "settle",
  };
}
