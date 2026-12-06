import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWarp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWarp,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../internal/locomotion/prepareStandPosture";
import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { prepareFrame as humanHandPrepareFrame } from "../internal/hand-placement/human-hand/prepareFrame";

/** The window: it opens at 0.5 s and lands at 1.5 s of a 2 s action. */
const FROM: number = 0.5;
const AT: number = 1.5;

/** The body's turn rate in the root-frame case, degrees per second. */
const TURN: number = 40;

/** The palm's target, from its authored place at the landing, metres. */
const REACH: IAutoMovieVector3 = { x: 0.06, y: 0.05, z: 0.08 };

/** The sole's target, from its authored place at the landing, metres. */
const STEP: IAutoMovieVector3 = { x: 0.03, y: 0.04, z: 0.1 };

/**
 * An effector warp moves a hand's or a foot's authored path onto a target by
 * an instant, in the chosen frame, and the limb refits to it.
 *
 * The authored motion stands at rest with the right hand raised before the
 * chest by a world goal; the warp opens at 0.5 s and lands at 1.5 s of 2 s.
 *
 * Scenarios:
 *
 * 1. The palm, warped onto a point (0.06, 0.05, 0.08) m from its authored
 *    place at 1.5 s, lands there at 1.5 s, although the raised hand's
 *    authored rotation lies beyond the wrist's range and gives way; before
 *    0.5 s the posture is the authored one, and inside the window the palm
 *    moves within film refinement of the displacement times 10u³ − 15u⁴ + 6u⁵.
 * 2. In the root's frame, on a body turning at 40 degrees per second with the
 *    hand riding it, the displacement read at 1.5 s turns with the body: at
 *    1.8 s the palm is moved by it turned 12 degrees about +Y.
 * 3. A hand stated only by joints still follows its moving body while warped.
 * 4. The left foot's sole, warped onto a point (0.03, 0.04, 0.1) m from its
 *    authored place, lands there at 1.5 s.
 * 5. Reading the seconds in another order gives the same postures.
 * 6. A head effector and a weight below 0 are refused on `effector` and
 *    `mask`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the landing, the share, the root frame, the posed limb, the foot, order independence and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes acts of the effector warp over synthetic plans and reads their goals and the posed palm and sole.
 * @evidence contracts/development/testing.md#independent-expectations The landing points are the authored places plus the stated offsets; the share is the minimum-jerk polynomial and the carried displacement the stated offset turned by the body's turn since the landing.
 */
export async function test_motions_authoring_warp_effector(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: rest });
  type Instant = "lead" | "warp" | "hold" | "start" | "end";
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lead", length: FROM, fixed: true },
        { name: "warp", length: AT - FROM, fixed: true },
        { name: "hold", length: 2 - AT, fixed: true },
      ],
    });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones([
    "rightHand",
    "rightLowerArm",
    "leftFoot",
  ]);
  const bones = (posture: IAutoMovieMotionHumanPosture) => demand.map(
    display(posture),
  );
  const surface = humanHandPrepareFrame(body, "right", "palm", "relaxed");
  const palm = (posture: IAutoMovieMotionHumanPosture) => surface(
    bones(posture),
  ).point;
  const resting = bones(rest);
  const raised: IAutoMovieMotionHumanPosture = {
    ...rest,
    limbs: {
      ...rest.limbs,
      rightArm: {
        point: AutoMovieEngineVector3.add(
          resting[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
          { x: 0.05, y: 0.25, z: 0.2 },
        ),
        bend: AutoMovieEngineVector3.add(
          resting[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
          { x: -0.1, y: 0, z: 0 },
        ),
        rotation: resting[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
      },
    },
  };
  function plan(
    posture: (seconds: number) => IAutoMovieMotionHumanPosture,
    props: Omit<IAutoMovieMotionHumanWarp.IEffector<Instant>, "phases" | "start" | "time">,
  ): Pick<IAutoMovieMotionHumanActionPlan, "posture"> {
    const base = prepareHumanPlan({
      end: phases.end,
      events: [],
      hands: ["right"],
      posture,
      contacts: posture(FROM).limbs.leftLeg?.planted
        ? [
            {
              part: "leftFoot",
              kind: "plant",
              start: 0,
              end: 1,
              support: { kind: "ground" },
            },
          ]
        : [],
    });
    const owner = AutoMovieMotionHumanAuthoring.over(context, [base]);
    const part = AutoMovieMotionHumanWarp.effector(owner, {
      phases,
      start: "warp",
      time: "hold",
      ...props,
    });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [part],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const frames = motion.inputs.map(({ target, delay }) =>
      AutoMovieMotionHumanFrame.prepareSample(owner, {
        target,
        ...(delay === undefined ? {} : { delay }),
      }),
    );
    return {
      posture(time) {
        const active = time === motion.end ? time * (1 - Number.EPSILON) : time;
        return read(
          active,
          frames.map((frame) => frame(active)),
          undefined,
          context.entry.posture,
        );
      },
    };
  }
  const point = (p: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position: p, rotation: AutoMovieEngineQuaternion.identity() },
  });
  const share = (t: number): number => {
    const u: number = Math.min(1, Math.max(0, (t - FROM) / (AT - FROM)));
    return u * u * u * (10 - 15 * u + 6 * u * u);
  };
  const pathFailures: string[] = [];
  function measure(
    label: string,
    actual: IAutoMovieVector3,
    expected: IAutoMovieVector3,
    bound: number,
  ): void {
    const error: number = AutoMovieEngineVector3.distance(actual, expected);
    if (!(error <= bound)) pathFailures.push(`${label} misses by ${error} m`);
  }

  // 1. The palm lands; the lead is untouched; the goal comes in by the share.
  const goal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    palm(raised),
    REACH,
  );
  const reached: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(
    () => raised,
    {
      effector: { type: "hand", side: "right" },
      target: point(goal),
    },
  );
  const given = bones(
    raised,
  )[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
  const asked = raised.limbs.rightArm!.rotation!;
  TestValidator.predicate(
    "the raised hand's rotation gives way by more than a degree",
    2 *
      Math.acos(
        Math.min(
          1,
          Math.abs(
            given.x * asked.x +
              given.y * asked.y +
              given.z * asked.z +
              given.w * asked.w,
          ),
        ),
      ) >
      Math.PI / 180,
  );
  measure("landing", palm(reached.posture(AT)), goal, 1e-9);
  const authoredPalm: IAutoMovieVector3 = palm(raised);
  measure("before opening", palm(reached.posture(0.3)), authoredPalm, 1e-9);
  measure("opening", palm(reached.posture(FROM)), authoredPalm, 1e-9);
  for (const t of [0.55, 0.7, 0.85, 1.0, 1.15, 1.3, 1.45])
    measure(
      `minimum-jerk approach at ${t} s`,
      palm(reached.posture(t)),
      AutoMovieEngineVector3.addScaled(authoredPalm, REACH, share(t)),
      AutoMovieEngineFilmTolerance.REFINEMENT,
    );

  // 2. The root's frame on a turning body.
  const turning = (seconds: number): IAutoMovieMotionHumanPosture => {
    const yaw: number = TURN * seconds;
    const spin = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      yaw,
    );
    const round = (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        raised.root,
        AutoMovieEngineQuaternion.rotateVector(
          spin,
          AutoMovieEngineVector3.subtract(p, raised.root),
        ),
      );
    const arm = raised.limbs.rightArm!;
    return {
      ...raised,
      yaw,
      limbs: {
        rightArm: {
          point: round(arm.point),
          bend: round(arm.bend),
          rotation: AutoMovieEngineQuaternion.multiply(spin, arm.rotation!),
        },
      },
    };
  };
  const landed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    palm(turning(AT)),
    REACH,
  );
  const rooted: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(
    turning,
    {
      effector: { type: "hand", side: "right" },
      target: point(landed),
      frame: "root",
    },
  );
  measure("root-frame landing", palm(rooted.posture(AT)), landed, 1e-9);
  measure(
    "root-frame hold",
    AutoMovieEngineVector3.subtract(
      palm(rooted.posture(1.8)),
      palm(turning(1.8)),
    ),
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        TURN * (1.8 - AT),
      ),
      REACH,
    ),
    AutoMovieEngineFilmTolerance.REFINEMENT,
  );

  // 3. A hand stated by joints.
  const free: IAutoMovieMotionHumanPosture["limbs"] = { ...rest.limbs };
  delete free.rightArm;
  const jointed = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...rest,
    root: { ...rest.root, x: rest.root.x + 0.03 * seconds },
    limbs: free,
  });
  const hanging: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    palm(jointed(AT)),
    REACH,
  );
  const carried: Pick<IAutoMovieMotionHumanActionPlan, "posture"> = plan(
    jointed,
    { effector: { type: "hand", side: "right" }, target: point(hanging) },
  );
  measure(
    "jointed hand opening",
    palm(carried.posture(FROM)),
    palm(jointed(FROM)),
    1e-9,
  );
  measure(
    "jointed hand approach",
    palm(carried.posture(1)),
    AutoMovieEngineVector3.addScaled(palm(jointed(1)), REACH, share(1)),
    AutoMovieEngineFilmTolerance.REFINEMENT,
  );
  measure("jointed hand landing", palm(carried.posture(AT)), hanging, 1e-9);

  // 4. The sole.
  const socket = body.surfaces.sockets.soleLeft;
  const soleDemand = body.poseResolution.prepareBones([socket.bone]);
  const sole = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const frame = soleDemand.map(
      display(posture),
    )[AutoMovieEngineBoneIndex[socket.bone]]!;
    return AutoMovieEngineVector3.add(
      frame.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, socket.point),
    );
  };
  const stepped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    sole(raised),
    STEP,
  );
  measure(
    "sole landing",
    sole(
      plan(() => raised, {
        effector: { type: "foot", side: "left" },
        target: point(stepped),
      }).posture(AT),
    ),
    stepped,
    1e-9,
  );
  TestValidator.equals(
    "the warped extremities follow their displayed paths",
    pathFailures,
    [],
  );

  // 5. Sample order.
  const seconds: number[] = [0.2, 0.9, 1.5, 1.9];
  const forward: string[] = seconds.map((t: number): string =>
    JSON.stringify(rooted.posture(t)),
  );
  const backward: string[] = [...seconds]
    .reverse()
    .map((t: number) => JSON.stringify(rooted.posture(t)))
    .reverse();
  TestValidator.equals(
    "the postures do not depend on read order",
    backward,
    forward,
  );

  // 6. Refusals.
  const refused = (axis: string, run: () => unknown): boolean =>
    captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axis;
  TestValidator.predicate(
    "a head effector and a negative weight are refused",
    refused("effector", () =>
      plan(() => raised, { effector: { type: "head" }, target: point(goal) }),
    ) &&
      refused("mask", () =>
        plan(() => raised, {
          effector: { type: "hand", side: "right" },
          target: point(goal),
          mask: { translation: { x: 1, y: -0.1, z: 1 } },
        }),
      ),
  );
}
