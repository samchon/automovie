import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWarp,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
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
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** The authored root's forward speed along +Z, metres per second. */
const SPEED: number = 0.2;

/** The window: it opens at 0.5 s and lands at 1.5 s of a 2 s action. */
const FROM: number = 0.5;
const AT: number = 1.5;

/** The fixed target: its origin, world metres, and its heading, degrees. */
const GOAL: IAutoMovieVector3 = { x: 0.12, y: 0.03, z: 0.45 };
const HEADING: number = 30;

/** The right hand's authored world goal at the start, metres. */
const HAND: IAutoMovieVector3 = { x: -0.25, y: 1.1, z: 0.35 };

/**
 * A root warp carries the whole authored motion rigidly so the root, or a
 * named bone, lands on a target by an instant, bringing the displacement in
 * by the minimum-jerk share and following a moving target.
 *
 * The authored motion glides forward at 0.2 m/s with a released foot and a
 * right-hand goal riding the root. A bent stance supplies a separate fixed
 * plant. The warp opens at 0.5 s and lands at 1.5 s of 2 s.
 *
 * Scenarios:
 *
 * 1. Displaced onto a world frame at (0.12, 0.03, 0.45) heading 30 degrees,
 *    the root lands on it exactly at 1.5 s, facing it; before 0.5 s nothing
 *    moves, and after 1.5 s the whole displacement holds on the authored path.
 * 2. Inside the window the root moves by the translation times
 *    10u³ − 15u⁴ + 6u⁵ at u = (t − 0.5) / 1, and the heading by the turn times
 *    the same share; a rotation rate of 2 completes the turn at 1.0 s.
 * 3. The left foot's planted contact stays fixed through a reachable shift.
 *    The released right foot and hand in the glide go round the root by the
 *    turn and move with the root.
 * 4. A mask of x and z only, with no rotation, leaves the height and the
 *    heading authored; `face` turns the root to face the target's origin from
 *    the landing point.
 * 5. A target that is the authored root itself 0.3 m ahead is followed live:
 *    at each second in the window the displacement is the target read then
 *    less the landing, so the root at 1.5 s is the authored root at 1.5 s plus
 *    0.3 m.
 * 6. With `point` the head, the head lands on the target exactly at 1.5 s,
 *    the turn taken about the root.
 * 7. A skew warp over a path that halts at 1.0 s brings half the
 *    displacement in by 0.75 s, a quarter of the window, and the whole of it
 *    while halted; a scale warp doubles the forward travel to land 0.2 m ahead
 *    of the authored landing, and moves the untravelled x by the time share.
 * 8. A posture turned whole lands its world root on the target.
 * 9. Reading the same prepared motion forward, backward and repeatedly
 *    gives the same displayed pose at each second.
 * 10. A landing instant not after the opening, a weight of 1.5 and a rotation
 *     rate of 0.5 are refused on `time`, `mask` and `mask.rotationRate`.
 * 11. After those seeks, exact end-to-end root travel is the authored travel
 *     plus the held displacement.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the landing, the share, the plants, the mask, the live target, the point, the modes, the turned posture, order independence and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the public warp over a synthetic gliding plan and observes its displayed roots and bone frames through the prepared evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Expected roots, headings and goals are the target, the minimum-jerk polynomial, the rigid turn about the root and the scale factor computed by hand from the authored path.
 */
export async function test_motions_authoring_warp_root(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {}, { subject: "a", posture: rest });
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const heading = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  });
  const positionTolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  const angleTolerance: number =
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
  const failures: string[] = [];
  function expect(label: string, condition: boolean): void {
    if (!condition) failures.push(label);
  }
  function root(pose: IAutoMoviePose): IAutoMovieTransform {
    return pose.root!;
  }
  function turns(
    pose: IAutoMoviePose,
    angle: number,
    tolerance: number = 1e-9,
  ): boolean {
    return (
      AutoMovieEngineQuaternion.angle(root(pose).rotation, heading(angle)) <=
      tolerance
    );
  }
  function samePose(a: IAutoMoviePose, b: IAutoMoviePose): boolean {
    if (
      !vclose(root(a).translation, root(b).translation, 1e-12) ||
      !qclose(root(a).rotation, root(b).rotation, 1e-12)
    )
      return false;
    const first = body.poseResolution.resolveMap(a);
    const second = body.poseResolution.resolveMap(b);
    return first.every((bone, i) => {
      const expected = second[i];
      return (
        bone === expected ||
        (bone !== undefined &&
          expected !== undefined &&
          vclose(bone.worldPosition, expected.worldPosition, 1e-12) &&
          qclose(bone.worldRotation, expected.worldRotation, 1e-12))
      );
    });
  }
  type Instant = "lead" | "warp" | "hold" | "start" | "end";
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lead", length: FROM, fixed: true },
        { name: "warp", length: AT - FROM, fixed: true },
        { name: "hold", length: 2 - AT, fixed: true },
      ],
    });
  function authoredRoot(seconds: number): IAutoMovieVector3 {
    return { x: rest.root.x, y: rest.root.y, z: rest.root.z + SPEED * seconds };
  }
  function glide(seconds: number): IAutoMovieMotionHumanPosture {
    const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: SPEED * seconds };
    return {
      ...rest,
      root: authoredRoot(seconds),
      limbs: {
        rightLeg: {
          ...rest.limbs.rightLeg!,
          planted: seconds < FROM - 0.25,
        },
        rightArm: {
          point: AutoMovieEngineVector3.add(HAND, ahead),
          bend: AutoMovieEngineVector3.add({ x: -0.4, y: 1.0, z: 0.1 }, ahead),
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    };
  }
  function loose(seconds: number): IAutoMovieMotionHumanPosture {
    return {
      ...rest,
      root: authoredRoot(seconds),
      limbs: {},
    };
  }
  function plan(
    posture: (seconds: number) => IAutoMovieMotionHumanPosture,
    props?: Omit<
      IAutoMovieMotionHumanWarp.IRoot<Instant>,
      "phases" | "start" | "time"
    >,
    { plant, hand }: { plant?: true; hand?: true } = {},
  ): (time: number) => IAutoMoviePose {
    const base = prepareHumanPlan({
      end: phases.end,
      events: [],
      hands: hand ? ["right"] : [],
      posture,
      contacts: plant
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
    const parts =
      props === undefined
        ? []
        : [
            AutoMovieMotionHumanWarp.root(owner, {
              phases,
              start: "warp",
              time: "hold",
              ...props,
            }),
          ];
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts,
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const frames = motion.inputs.map(({ target, delay }) =>
      AutoMovieMotionHumanFrame.prepareSample(owner, {
        target,
        ...(delay === undefined ? {} : { delay }),
      }),
    );
    return (time: number): IAutoMoviePose =>
      display(
        read(
          time,
          frames.map((frame) => frame(time)),
          undefined,
          context.entry.posture,
        ),
      );
  }
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: GOAL,
      rotation: heading(HEADING),
    },
  };
  const translation: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    GOAL,
    authoredRoot(AT),
  );

  // 1. The landing, the untouched lead and the held displacement.
  const warped = plan(glide, { target }, { hand: true });
  const unwarped = plan(glide, undefined, { hand: true });
  const landed = warped(AT);
  expect(
    "the root lands on the target facing it",
    vclose(root(landed).translation, GOAL, 1e-12) && turns(landed, HEADING),
  );
  expect(
    "nothing moves before the window opens",
    samePose(warped(0.3), unwarped(0.3)),
  );
  const opening = warped(FROM);
  expect(
    "the root first meets the warp at the authored opening",
    vclose(root(opening).translation, authoredRoot(FROM), 1e-12) &&
      turns(opening, 0),
  );
  const held = warped(1.8);
  expect(
    "the whole displacement holds after the landing",
    vclose(
      root(held).translation,
      AutoMovieEngineVector3.add(authoredRoot(1.8), translation),
      positionTolerance,
    ) && turns(held, HEADING, angleTolerance),
  );

  // 2. The minimum-jerk share, and a faster turn.
  const share = (t: number): number => {
    const u: number = Math.min(1, Math.max(0, (t - FROM) / (AT - FROM)));
    return u * u * u * (10 - 15 * u + 6 * u * u);
  };
  expect(
    "the root and the heading come in by the minimum-jerk share",
    [0.6, 0.85, 1.0, 1.3].every((t: number): boolean => {
      const pose = warped(t);
      return (
        vclose(
          root(pose).translation,
          AutoMovieEngineVector3.add(
            authoredRoot(t),
            AutoMovieEngineVector3.scale(translation, share(t)),
          ),
          positionTolerance,
        ) && turns(pose, HEADING * share(t), angleTolerance)
      );
    }),
  );
  const quick = plan(loose, {
    target,
    mask: { rotationRate: 2 },
  });
  expect(
    "a rotation rate of 2 completes the turn halfway",
    turns(quick(1.0), HEADING, angleTolerance) &&
      turns(quick(0.75), HEADING * share(1.0), angleTolerance),
  );

  // 3. The plant that stays and the goals that ride.
  const t3: number = 1.2;
  const pivot: IAutoMovieVector3 = authoredRoot(t3);
  const turn = heading(HEADING * share(t3));
  const carried = (p: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(p, pivot),
        ),
      ),
      AutoMovieEngineVector3.scale(translation, share(t3)),
    );
  const demand = body.poseResolution.prepareBones([
    "leftUpperLeg",
    "leftFoot",
    "leftToes",
    "rightFoot",
    "rightHand",
    "head",
  ]);
  const placed = demand.map(warped(t3));
  const under = demand.map(unwarped(t3));
  const right = AutoMovieEngineBoneIndex.rightFoot;
  const hand = AutoMovieEngineBoneIndex.rightHand;
  const hip = AutoMovieEngineBoneIndex.leftUpperLeg;
  const knee = AutoMovieEngineBoneIndex.leftLowerLeg;
  const ankle = AutoMovieEngineBoneIndex.leftFoot;
  const plant = AutoMovieEngineBoneIndex.leftToes;
  const stance: IAutoMovieMotionHumanPosture = {
    ...rest,
    root: { ...rest.root, y: rest.root.y - 0.06 },
    limbs: { leftLeg: rest.limbs.leftLeg! },
  };
  const anchoredTarget = AutoMovieEngineVector3.add(stance.root, {
    x: 0.03,
    y: 0,
    z: 0.05,
  });
  const anchored = plan(
    () => stance,
    {
      target: {
        type: "world",
        transform: { position: anchoredTarget, rotation: heading(12) },
      },
    },
    { plant: true },
  );
  const firstPlant = demand.map(anchored(FROM));
  const landedPlantPose = anchored(AT);
  const landedPlant = demand.map(landedPlantPose);
  const legLength =
    AutoMovieEngineVector3.distance(body.rest[hip]!, body.rest[knee]!) +
    AutoMovieEngineVector3.distance(body.rest[knee]!, body.rest[ankle]!);
  expect(
    "the opening's plant stays",
    vclose(root(landedPlantPose).translation, anchoredTarget, positionTolerance) &&
      turns(landedPlantPose, 12, angleTolerance) &&
      AutoMovieEngineVector3.distance(
        landedPlant[hip]!.worldPosition,
        firstPlant[ankle]!.worldPosition,
      ) < legLength - positionTolerance &&
      vclose(
        landedPlant[plant]!.worldPosition,
        firstPlant[plant]!.worldPosition,
        positionTolerance,
      ),
  );
  expect(
    "the released foot follows the rigid displacement",
    vclose(
      placed[right]!.worldPosition,
      carried(under[right]!.worldPosition),
      positionTolerance,
    ),
  );
  expect(
    "the wrist follows the rigid displacement",
    vclose(
      placed[hand]!.worldPosition,
      carried(under[hand]!.worldPosition),
      positionTolerance,
    ),
  );
  const carriedWrist: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    turn,
    under[hand]!.worldRotation,
  );
  expect(
    "the carried wrist turns with the root",
    AutoMovieEngineQuaternion.angle(placed[hand]!.worldRotation, carriedWrist) <=
      angleTolerance,
  );

  // 4. The mask and the facing turn.
  const masked = plan(loose, {
    target,
    mask: { translation: { x: 1, y: 0, z: 1 }, rotation: 0 },
  })(AT);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(target.transform.rotation),
    translation,
  );
  expect(
    "a mask of x and z without rotation keeps the height and the heading",
    vclose(
      root(masked).translation,
      AutoMovieEngineVector3.add(
        authoredRoot(AT),
        AutoMovieEngineQuaternion.rotateVector(target.transform.rotation, {
          x: local.x,
          y: 0,
          z: local.z,
        }),
      ),
      1e-12,
    ) && turns(masked, 0),
  );
  const faced = plan(loose, {
    target,
    mask: { turn: "face" },
  })(AT);
  expect(
    "`face` turns the root toward the target's origin from the landing",
    turns(faced, (Math.atan2(translation.x, translation.z) * 180) / Math.PI) &&
      vclose(root(faced).translation, GOAL, 1e-12),
  );

  // 5. A live target: the authored root itself, 0.3 m ahead.
  const live = plan(loose, {
    target: {
      type: "offset",
      of: { type: "root" },
      transform: {
        position: { x: 0, y: 0, z: 0.3 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      axes: "world",
    },
    mask: { rotation: 0 },
  });
  expect(
    "a moving target is read at each second until the landing",
    [0.8, 1.2].every((t: number): boolean =>
      vclose(
        root(live(t)).translation,
        AutoMovieEngineVector3.add(
          authoredRoot(t),
          AutoMovieEngineVector3.scale(
            {
              x: 0,
              y: 0,
              z: SPEED * t + 0.3 - SPEED * AT,
            },
            share(t),
          ),
        ),
        positionTolerance,
      ),
    ) &&
      vclose(
        root(live(AT)).translation,
        AutoMovieEngineVector3.add(authoredRoot(AT), { x: 0, y: 0, z: 0.3 }),
        1e-12,
      ),
  );

  // 6. The head lands, the turn about the root.
  const headed = plan(loose, {
    target,
    point: { type: "link", link: "head" },
  })(AT);
  const head = demand.map(headed)[AutoMovieEngineBoneIndex.head]!;
  expect(
    "the named bone lands on the target",
    vclose(head.worldPosition, GOAL, 1e-9) && turns(headed, HEADING),
  );

  // 7. Skew over a halting path, and scale.
  const halting = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...loose(seconds),
    root: authoredRoot(Math.min(seconds, 1.0)),
  });
  const skewed = plan(halting, {
    target,
    mode: "skew",
    mask: { rotation: 0 },
  });
  const halted: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    GOAL,
    authoredRoot(1.0),
  );
  expect(
    "a skew warp gains its displacement only while the path moves",
    vclose(
      root(skewed(0.75)).translation,
      AutoMovieEngineVector3.add(
        authoredRoot(0.75),
        AutoMovieEngineVector3.scale(halted, 0.5),
      ),
      positionTolerance,
    ) && vclose(root(skewed(1.25)).translation, GOAL, positionTolerance),
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    authoredRoot(AT),
    { x: 0.05, y: 0, z: SPEED * (AT - FROM) },
  );
  const scaled = plan(loose, {
    target: {
      type: "world",
      transform: {
        position: ahead,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
    mode: "scale",
  });
  expect(
    "a scale warp doubles the travel and moves the untravelled axis by time",
    [0.8, 1.2].every((t: number): boolean =>
      vclose(
        root(scaled(t)).translation,
        {
          x: rest.root.x + 0.05 * share(t),
          y: rest.root.y,
          z: rest.root.z + SPEED * FROM + 2 * SPEED * (t - FROM),
        },
        positionTolerance,
      ),
    ) && vclose(root(scaled(AT)).translation, ahead, 1e-12),
  );

  // 8. A posture turned whole.
  const about: IAutoMovieVector3 = { x: 0.1, y: 1.0, z: 0.2 };
  const tilt = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
    35,
  );
  const tumbling = (seconds: number): IAutoMovieMotionHumanPosture => ({
    ...loose(seconds),
    rotation: { about, turn: tilt },
  });
  const tumbled = plan(tumbling, {
    target,
  })(AT);
  expect(
    "a posture turned whole lands its world root on the target",
    vclose(root(tumbled).translation, GOAL, 1e-9),
  );

  // 9. Sample order.
  const seconds: number[] = [0, 0.2, FROM, 0.7, 1.1, AT, 1.9, 2];
  const forward: IAutoMoviePose[] = seconds.map(warped);
  expect(
    "the displayed poses do not depend on read order or repeated seeks",
    [7, 6, 0, 5, 4, 1, 3, 3, 2, 1].every((i) =>
      samePose(warped(seconds[i]!), forward[i]!),
    ),
  );

  // 10. Refusals.
  const refused = (axis: string, run: () => unknown): boolean =>
    captureRefusal(AutoMovieMotionHumanRefusal, run)?.axis === axis;
  expect(
    "a landing not after the opening, a weight above 1 and a slow turn are refused",
    refused("time", () =>
      AutoMovieMotionHumanWarp.root(context, {
        phases,
        target,
        start: "hold",
        time: "warp",
      }),
    ) &&
      refused("mask", () =>
        plan(loose, { target, mask: { translation: { x: 1.5, y: 1, z: 1 } } }),
      ) &&
      refused("mask.rotationRate", () =>
        plan(loose, { target, mask: { rotationRate: 0.5 } }),
      ),
  );

  // 11. The full displacement still holds at the exact terminal second.
  expect(
    "the root travels the authored distance plus the held displacement",
    vclose(
      AutoMovieEngineVector3.subtract(
        root(warped(2)).translation,
        root(warped(0)).translation,
      ),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(authoredRoot(2), authoredRoot(0)),
        translation,
      ),
      1e-12,
    ),
  );
  TestValidator.equals("displayed root warp scenarios", failures, []);
}
