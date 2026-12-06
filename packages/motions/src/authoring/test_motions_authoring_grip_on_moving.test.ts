import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { GripGeometryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/internal/GripGeometryFixture";

/**
 * A translating grasp meets the site's velocity and brings the hand to rest.
 *
 * Scenarios:
 *
 * 1. A mounted bar recedes 6 cm/s from a standing performer during approach.
 *    The hand matches the incoming velocity, takes the bar off its carrier,
 *    and brings it and the wrist to rest at the end of the braking span.
 * 2. Stationary sites, fixtures, and props driven by their own scene
 *    motion refuse a moving grip on arrive.
 * 3. The same mount turning through the straight fixture's closure pose
 *    refuses even though it still translates.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the translating handoff, braking endpoint and rejected sites.
 * @evidence contracts/development/testing.md#behavioral-verification A single placed grip exposes the displayed wrist and prop across the custody change.
 * @evidence contracts/development/testing.md#independent-expectations The carrier sets the incoming velocity, and uniform braking gives the endpoint travel independently of the wrist and prop readers.
 */
export async function test_motions_authoring_grip_on_moving(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const rail: IAutoMovieMotionHumanProp = GripGeometryFixture.stockRail();
  const speed: number = 0.06;
  const closure: number = 0.6;
  const braking: number = 0.9;
  const stop: number = closure + braking;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const velocity: IAutoMovieVector3 = { ...zero, z: speed };
  const carrier: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carrier",
    { affordances: [testAffordance("socket", "socket", zero)] },
    { at: rail.frame.position, yaw: 0 },
    (t: number) => ({
      at: AutoMovieEngineVector3.addScaled(rail.frame.position, velocity, t),
      yaw: 0,
    }),
  );
  const mounted: IAutoMovieMotionHumanProp = {
    ...rail,
    mounted: {
      prop: carrier.subject,
      point: "socket",
      offset: { position: zero, rotation: rail.frame.rotation },
    },
  };
  function play(support: IAutoMovieMotionHumanProp): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "moving-grip",
      performers: [
        {
          subject: "actor",
          body,
          at: zero,
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [support, mounted],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "grip",
        params: {},
        template: (context) => {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "reach", length: closure, fixed: true, event: false },
              { name: "close", length: braking, fixed: true, event: false },
            ],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: AutoMovieMotionHumanBase.entered(context, { phases }),
            parts: [
              AutoMovieMotionHumanGrip.on(context, {
                phases,
                target: GripGeometryFixture.BAR,
                side: "right",
                time: "close",
                arrive: "moving",
              }),
            ],
          });
        },
      }).node,
    });
  }
  const performance: AutoMovieMotionHumanPerformance = play(carrier);
  const show: (t: number) => IAutoMovieResolvedBones = performance
    .preparePerformer("actor")
    .prepareBones(["rightHand"]);
  function wrist(t: number): IAutoMovieVector3 {
    return hand(t).worldPosition;
  }
  function hand(t: number): IAutoMovieResolvedBone {
    return show(t)[AutoMovieEngineBoneIndex.rightHand]!;
  }
  const carried: (t: number) => IAutoMovieRigidTransform =
    performance.prop(rail.subject);
  function prop(t: number): IAutoMovieVector3 {
    return carried(t).position;
  }
  const delta: number = 0.0001;
  const advance: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    velocity,
    braking / 2,
  );
  const meet: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    rail.frame.position,
    velocity,
    closure,
  );
  const handAtClosure: IAutoMovieResolvedBone = hand(closure);
  const handAfterClosure: IAutoMovieResolvedBone = hand(closure + delta);
  const closed: IAutoMovieVector3 = handAtClosure.worldPosition;
  const braked: IAutoMovieVector3 = wrist(stop);

  TestValidator.predicate(
    "the mount puts the bar on its prescribed path through closure",
    vclose(
      prop(closure - delta),
      AutoMovieEngineVector3.addScaled(meet, velocity, -delta),
      1e-6,
    ) && vclose(prop(closure), meet, 1e-6),
  );
  closeVector(
    "incoming wrist velocity at closure",
    rate(wrist(closure - delta), closed),
    velocity,
    0.003,
  );
  closeVector(
    "outgoing wrist velocity at closure",
    rate(closed, handAfterClosure.worldPosition),
    velocity,
    0.003,
  );
  const taken: IAutoMovieVector3 = prop(closure);
  const stopped: IAutoMovieVector3 = prop(stop);
  const outgoing: IAutoMovieVector3 = prop(closure + delta);
  const wristTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    handAfterClosure.worldRotation,
    AutoMovieEngineQuaternion.inverse(handAtClosure.worldRotation),
  );
  const rigid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    handAfterClosure.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      wristTurn,
      AutoMovieEngineVector3.subtract(taken, closed),
    ),
  );
  const wristSpeed: number =
    AutoMovieEngineQuaternion.angle(
      handAtClosure.worldRotation,
      handAfterClosure.worldRotation,
    ) / delta;
  const rigidVelocity: IAutoMovieVector3 = rate(taken, rigid);
  closeVector(
    `outgoing bar velocity at closure (wrist predicts ${JSON.stringify(rigidVelocity)} m/s at ${wristSpeed} rad/s)`,
    rate(taken, outgoing),
    velocity,
    0.003,
  );
  closeVector(
    "wrist travel during braking",
    AutoMovieEngineVector3.subtract(braked, closed),
    advance,
    0.001,
  );
  closeVector(
    "bar position at the end of braking",
    stopped,
    AutoMovieEngineVector3.add(meet, advance),
    0.001,
  );
  closeVector(
    "wrist velocity just before rest",
    rate(wrist(stop - delta), braked),
    zero,
    0.003,
  );
  closeVector(
    "bar velocity just before rest",
    rate(prop(stop - delta), stopped),
    zero,
    0.003,
  );

  function closeVector(
    label: string,
    actual: IAutoMovieVector3,
    expected: IAutoMovieVector3,
    tolerance: number,
  ): void {
    TestValidator.predicate(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)} within ${tolerance}`,
      vclose(actual, expected, tolerance),
    );
  }
  for (const [label, target] of [
    ["a stationary site", rail],
    ["a fixed prop", { ...rail, fixed: true }],
    ["an independently driven prop", { ...rail, motion: carrier.motion! }],
  ] as const) {
    const context = motionActionContext(body, {}, { props: [target] });
    const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanGrip.on(context, {
        phases: GripGeometryFixture.phasesOf(context),
        target: GripGeometryFixture.BAR,
        side: "right",
        time: "contact",
        arrive: "moving",
      }),
    );
    TestValidator.equals(
      `${label} refuses moving custody`,
      refused?.axis,
      "arrive",
    );
  }

  const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ ...zero, y: 1 });
  const turn = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    play({
      ...carrier,
      motion: (t: number): IAutoMovieRigidTransform => ({
        ...carrier.motion!(t),
        rotation: yaw(30 * (t - closure)),
      }),
    }),
  );
  TestValidator.equals(
    "a turning mount refuses moving custody",
    turn?.axis,
    "arrive",
  );

  function rate(from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(to, from),
      1 / delta,
    );
  }
}
