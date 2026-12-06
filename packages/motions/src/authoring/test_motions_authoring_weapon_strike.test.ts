import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWeapon,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** A lead straight punch's peak fist speed, novice to elite (Liu et al. 2022). */
const PEAK: IAutoMovieMotionHumanVariation.IRange = {
  key: "test.punch.peak",
  novice: 6.317,
  elite: 7.162,
  unit: "m/s",
  axis: "speed",
  source: {
    type: "cited",
    citation: "Liu et al. 2022, Frontiers in Physiology 13, 1015154",
  },
};

/**
 * The weapon owner's strike drives a limb's surface onto a target through
 * `AutoMovieMotionHumanReach.strike`, names its decisive event by outcome,
 * offers the limb only for a `stop`, and refuses props it cannot strike with.
 *
 * The performer stands at the origin facing +Z; the target is a world frame
 * ahead, below and to the right of its right upper arm's root. The hand
 * cases use the fist surface on a neutral entry posture. The target's +Y faces
 * the performer. The phases are `windup` (0.1 s), `delivery` (0.25 s) and
 * `impact` (0.5 s): the strike launches at `delivery` and lands at `impact`.
 *
 * Scenarios:
 *
 * 1. A `land` strike of the right arm writes the right arm, names `contact` at
 *    the contact second, offers no weapon, reports the arm's
 *    impact share default `strike.impactSpeed.arm` (0.78) and the peak range's
 *    key.
 * 2. A `stop` strike also offers the right arm, with the strike record whose
 *    end joint is the right hand and whose stop is undefined until a contact is
 *    committed.
 * 3. A `miss` names `passed` instead of `contact`, and a `feint` names `shown`;
 *    neither offers a weapon. A head butt lists its forehead goal for the
 *    trunk's lean, full at the contact, and names `contact`. An elbow strike
 *    at a point one upper-arm length ahead of the shoulder writes the arm and names
 *    `contact`.
 * 4. Refusals: instants out of order (`start`), a left-hand surface on the right
 *    arm and a held weapon with a `stop` (`effector`), a direction out of the
 *    surface (`through`), a head strike that would stop (`outcome`), a feint
 *    share of 1 (`outcome.share`), a miss clearance of 0 (`outcome.clearance`)
 *    and an impact share of 1.5 (`impact`).
 * 5. The same props give the same events and the same arm posture at three
 *    seconds, read in forward and reverse order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the outcome's event, the weapon, the defaults, the record and each refusal's axis.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the strike with authored props per outcome and reads the part's events, weapons, defaults, variations and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The event's share is the contact instant over the duration computed from the phase lengths; the default and the end joint are the documented contract values.
 */
export async function test_motions_authoring_weapon_strike(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      },
    },
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "windup", length: 0.1, fixed: true },
        { name: "delivery", length: 0.25, fixed: true },
        { name: "impact", length: 0.5, fixed: true },
      ],
    });
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(context.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: {
        x: shoulder.x - 0.12,
        y: shoulder.y - 0.16,
        z: shoulder.z + 0.37,
      },
      // +Y turned to -Z: a quarter turn about -X.
      rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    },
  };
  function strike(
    outcome: IAutoMovieMotionHumanWeapon.IOutcome,
    more: Partial<IAutoMovieMotionHumanWeapon.IStrike<string>> = {},
  ): IAutoMovieMotionHumanPrepared {
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanWeapon.strike(context, {
        phases,
        limb: "rightArm",
        effector: { type: "hand", side: "right", surface: "fist" },
        target,
        outcome,
        peak: PEAK,
        start: "delivery",
        time: "impact",
        end: "end",
        ...more,
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    });
  }
  const contactSecond: number = 0.1 + 0.25;
  function eventAtContact(
    plan: IAutoMovieMotionHumanPrepared,
    name: string,
  ): boolean {
    return plan.events.some(
      (event: IAutoMovieMotionEvent): boolean =>
        event.name === name && nclose(event.time, contactSecond),
    );
  }

  // 1. A landed strike.
  const land = strike({ type: "land" });
  TestValidator.predicate(
    "a landed strike writes the arm and names its contact",
    land.tracks.some((p) => p.type === "limb" && p.limb === "rightArm") &&
      eventAtContact(land, "contact") &&
      (land.weapons ?? []).length === 0 &&
      land.defaults.some(
        (d): boolean => d.key === "strike.impactSpeed.arm" && d.value === 0.78,
      ) &&
      (land.variations ?? []).some((v): boolean => v.key === PEAK.key),
  );

  // 2. A stopped strike offers the arm with its record.
  const stop = strike({ type: "stop" });
  const record = stop.weapons.find((weapon) => weapon.record !== undefined)?.record?.();
  TestValidator.predicate(
    "a stopped strike offers the arm with its record",
    stop.weapons.length > 0 &&
      stop.weapons.every((weapon) => weapon.rides?.join() === "weapon.rightArm") &&
      eventAtContact(stop, "contact") &&
      record?.limb === "rightHand" &&
      record.stop(phases.end) === undefined,
  );

  // 3. A miss and a feint.
  const miss = strike({
    type: "miss",
    clearance: 0.15,
  });
  const feint = strike({
    type: "feint",
    share: 0.4,
  });
  TestValidator.predicate(
    "a miss names passed and a feint names shown, offering nothing",
    eventAtContact(miss, "passed") &&
      !miss.events.some((event) => event.name === "contact") &&
      eventAtContact(feint, "shown") &&
      (miss.weapons ?? []).length === 0 &&
      (feint.weapons ?? []).length === 0,
  );

  // A head butt: the trunk keeps the forehead on the target from the contact.
  const region = body.surfaces.regions.forehead;
  const bones = body.poseResolution.prepareBones([
    region.bone, "leftUpperLeg", "rightUpperLeg",
  ]).map(context.entry.pose);
  const head = bones[AutoMovieEngineBoneIndex[region.bone]]!;
  const forehead = AutoMovieEngineVector3.add(
    head.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(head.worldRotation, region.point),
  );
  const left = bones[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
  const right = bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition;
  const hips = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(left, right),
    0.5,
  );
  const hinge = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(left, right),
  );
  const headTarget = AutoMovieEngineVector3.add(
    hips,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(hinge)(20),
      AutoMovieEngineVector3.subtract(forehead, hips),
    ),
  );
  const butt = strike(
    { type: "land" },
    {
      effector: { type: "head" },
      target: {
        type: "world",
        transform: { ...target.transform, position: headTarget },
      },
    },
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const headAt = body.poseResolution.prepareBones([region.bone]);
  const placedHead = headAt.map(display(reader(butt)(contactSecond)))[
    AutoMovieEngineBoneIndex[region.bone]
  ]!;
  const placedForehead = AutoMovieEngineVector3.add(
    placedHead.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      placedHead.worldRotation,
      region.point,
    ),
  );
  TestValidator.predicate(
    "a head strike leans the trunk onto its target and names its contact",
    vclose(placedForehead, headTarget, 0.001001) &&
      eventAtContact(butt, "contact") &&
      (butt.weapons ?? []).length === 0,
  );

  // An elbow strike: the elbow driven onto a point one upper arm ahead of
  // the shoulder, the forearm folded behind it.
  const elbowTarget: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y,
    z: shoulder.z + body.measure.upperArm,
  };
  const elbow = strike(
    { type: "land" },
    {
      effector: { type: "elbow", side: "right" },
      through: { x: 1, y: -0.25, z: 0 },
      target: {
        type: "world",
        transform: {
          position: elbowTarget,
          rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
        },
      },
    },
  );
  // On the entry posture held, whose shoulder the target was placed from.
  function reader(motion: IAutoMovieMotionHumanPrepared) {
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const frames = motion.inputs.map(({ target, delay }) =>
      AutoMovieMotionHumanFrame.prepareSample(context, {
        target,
        ...(delay === undefined ? {} : { delay }),
      }),
    );
    return (t: number) =>
      read(
        t,
        frames.map((sample) => sample(t)),
        undefined,
        context.entry.posture,
      );
  }
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body)(
    reader(elbow)(phases.time("impact")),
  );
  const landed = body.poseResolution.prepareBones(["rightLowerArm"])
    .map(pose)[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
  const missDistance: number = AutoMovieEngineVector3.distance(
    landed,
    elbowTarget,
  );
  TestValidator.predicate(
    `an elbow strike lays the elbow on its target at the contact (${missDistance} m)`,
    elbow.tracks.some((p) => p.type === "limb" && p.limb === "rightArm") &&
      eventAtContact(elbow, "contact") &&
      // Within the endpoint scatter's few millimetres and the solve's fit.
      missDistance < 0.03,
  );

  // 4. Refusals.
  const cases: readonly [string, () => unknown][] = [
    [
      "start",
      () => strike({ type: "land" }, { start: "impact", time: "delivery" }),
    ],
    [
      "effector",
      () =>
        strike({ type: "land" }, { effector: { type: "hand", side: "left" } }),
    ],
    [
      "effector",
      () =>
        strike({ type: "stop" }, { effector: { type: "held", prop: "stick" } }),
    ],
    [
      "through",
      () => strike({ type: "land" }, { through: { x: 0, y: 1, z: 0 } }),
    ],
    ["outcome", () => strike({ type: "stop" }, { effector: { type: "head" } })],
    ["outcome.share", () => strike({ type: "feint", share: 1 })],
    ["outcome.clearance", () => strike({ type: "miss", clearance: 0 })],
    ["impact", () => strike({ type: "land" }, { impact: 1.5 })],
  ];
  for (const [axis, run] of cases) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(run);
    TestValidator.predicate(
      `a strike is refused on ${axis}`,
      found !== null &&
        found.kind === "parameter" &&
        found.axis === axis &&
        found.fix.length > 0,
    );
  }

  // 5. Determinism, read forward and in reverse.
  const again = strike({ type: "land" });
  const seconds: readonly number[] = [0.15, phases.time("impact"), 0.6];
  const hand = body.poseResolution.prepareBones(["rightHand"]);
  function wrist(
    plan: IAutoMovieMotionHumanPrepared,
    order: readonly number[],
  ): IAutoMovieVector3[] {
    const posture = reader(plan);
    return order.map(
      (t) => hand.map(display(posture(t)))[AutoMovieEngineBoneIndex.rightHand]!
        .worldPosition,
    );
  }
  const forward = wrist(land, seconds);
  const backward = wrist(again, [...seconds].reverse()).reverse();
  TestValidator.predicate(
    "the same props give the same contact and wrist, in any reading order",
    eventAtContact(again, "contact") &&
      forward.every((point, index) => vclose(point, backward[index]!)),
  );
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
