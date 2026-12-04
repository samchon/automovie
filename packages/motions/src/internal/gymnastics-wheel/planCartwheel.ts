import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCartwheel,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnasticsWheel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { standEntry } from "../../compose/locomotion/standEntry";
import { exerciseKeyShown } from "../exercise-keys/exerciseKeyShown";
import { exerciseKeyStanding } from "../exercise-keys/exerciseKeyStanding";
import { exerciseKeyPosed } from "../exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyBlend } from "../exercise-keys/prepareExerciseKeyBlend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareGymnasticsRollingWheel } from "./prepareGymnasticsRollingWheel";
import { prepareGymnasticsWheelAngleTime } from "./prepareGymnasticsWheelAngleTime";
import { readGymnasticsWheelContacts } from "./readGymnasticsWheelContacts";
import { readGymnasticsWheelLaidHeight } from "./readGymnasticsWheelLaidHeight";
import { prepareGymnasticsWheelPlants } from "./prepareGymnasticsWheelPlants";
import { edgeGymnasticsWheelFeet } from "./edgeGymnasticsWheelFeet";
import { CARTWHEEL_SOLVE_STEP_DEGREES } from "./CARTWHEEL_SOLVE_STEP_DEGREES";
import { CARTWHEEL_SHAPE_DEGREES } from "./CARTWHEEL_SHAPE_DEGREES";
import { prepareCartwheelWheelPose } from "./prepareCartwheelWheelPose";

/**
 * A cartwheel: the body turns once about its front-to-back axis, sideways,
 * passing from one foot to one hand, the other hand, and the other foot, and
 * stands again a wheel's roll to the side.
 *
 * The body is a wheel of four spokes: the arms raised wide overhead and the
 * legs straddled, held as one rigid shape while it turns. At every angle the
 * spoke that reaches lowest bears, the root's height puts that hand's wrist or
 * that foot's ankle at the height it has when it bears, and the root travels so
 * the bearing joint stays where it came down: a wheel rolling without slipping
 * on its spokes' ends. Nothing is integrated; the turn's angle follows
 * minimum-jerk progress over the cartwheel's seconds. The turn is one axis, the
 * roll, with no pitch and no change of heading.
 *
 * Events: `handsDown` (the first hand bears), `inverted` (half the turn),
 * `feetDown` (the first foot bears again).
 *
 * First pass: the body takes the wheel's shape over the first eighth of the
 * turn and leaves it over the last, while it already bears on a foot, so that
 * foot's joint is kept only as well as the changing shape allows; the hands and
 * the feet are carried by the rigid turn and are not laid flat by a solve while
 * carried, but each limb that bears is laid where it came down
 * (`GymnasticsWheelPlants`); no run-up, no lunge into the first hand and no
 * push off the second are shown. A round-off, a handspring and a vault are not
 * this law: they bend the body between their supports or fly between them.
 */
export function planCartwheel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCartwheel.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "seconds",
    context.params.duration ?? SECONDS,
    0,
    "s",
  );
  const sign: number = context.params.to === "right" ? 1 : -1;
  const standing: IAutoMovieMotionHumanPosture = standEntry(context);
  // The shape leaves the body as the entry shows it, its stance and its
  // feet, and closes on the relaxed stand.
  const wheeled: IAutoMovieMotionHumanExerciseKey.IKey = prepareCartwheelWheelPose(body);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const entering: ReturnType<typeof prepareExerciseKeyBlend> =
    prepareExerciseKeyBlend(exerciseKeyShown(context.entry.pose), wheeled);
  const leaving: ReturnType<typeof prepareExerciseKeyBlend> =
    prepareExerciseKeyBlend(exerciseKeyStanding(body), wheeled);

  // The body at an angle of the turn, its root at the origin.
  function shaped(angle: number): IAutoMovieMotionHumanPosture {
    return {
      ...exerciseKeyPosed(
        angle <= 180
          ? entering(share(angle / CARTWHEEL_SHAPE_DEGREES))
          : leaving(share((360 - angle) / CARTWHEEL_SHAPE_DEGREES)),
        standing.yaw,
      ),
      roll: sign * angle,
    };
  }

  // The spokes, each bearing at the height its joint has when it bears:
  // an ankle's when the body stands on it, a wrist's over a laid palm.
  const entered: IAutoMovieResolvedBones = preparePoseBones(body, [
    "leftFoot",
    "rightFoot",
  ])(context.entry.pose);
  const laid: number = readGymnasticsWheelLaidHeight(body);
  // The leading side first, so the leading foot keeps the weight from the
  // stand, where both feet are level (`GymnasticsWheel.roll`'s tie rule).
  const spokes: IAutoMovieMotionHumanGymnasticsWheel.ISpoke[] = (
    sign < 0 ? SPOKES : SPOKES_RIGHT
  ).map(
    (bone: Spoke): IAutoMovieMotionHumanGymnasticsWheel.ISpoke => ({
      bones: [bone],
      height: bone.endsWith("Hand")
        ? laid
        : entered[AutoMovieEngineBoneIndex[bone]]!.worldPosition.y,
      support: { kind: "ground" },
    }),
  );
  const rolling: IAutoMovieMotionHumanGymnasticsWheel.IWheel =
    prepareGymnasticsRollingWheel({
      body,
      shaped,
      spokes,
      // The root where the entry shows it, so the first foot bears where
      // it stands.
      start: context.entry.pose.root?.translation ?? standing.root,
      until: 360,
      step: CARTWHEEL_SOLVE_STEP_DEGREES,
    });

  // The seconds at which the turn reaches an angle.
  const when: ReturnType<typeof prepareGymnasticsWheelAngleTime> =
    prepareGymnasticsWheelAngleTime(360, duration);
  // The wheel bears on one spoke a row, but the cartwheel ends standing on
  // both feet: the foot that landed first stays down while the other comes
  // down beside it, so its last window runs to the end.
  const contacts: IAutoMovieMotionHumanContactWindow[] =
    readGymnasticsWheelContacts(
      rolling,
      spokes,
      (angle: number): number => when(angle) / duration,
    ).map(
      (
        window: IAutoMovieMotionHumanContactWindow,
        index: number,
        all: readonly IAutoMovieMotionHumanContactWindow[],
      ): IAutoMovieMotionHumanContactWindow =>
        index === all.length - 2 &&
        window.part.endsWith("Foot") &&
        all[index + 1]!.part.endsWith("Foot") &&
        all[index + 1]!.part !== window.part
          ? { ...window, end: 1 }
          : window,
    );
  const inverted: number = when(180);
  function first(suffix: string, after: number): number {
    return (
      contacts.find(
        (
          window: IAutoMovieMotionHumanContactWindow,
          index: number,
        ): boolean => index >= after && window.part.endsWith(suffix),
      )?.start ?? 0.5
    );
  }
  const events: IAutoMovieMotionEvent[] = [
    { name: "handsDown", time: (first("Hand", 0)) * duration },
    { name: "inverted", time: inverted },
    {
      name: "feetDown",
      time: (first(
        "Foot",
        contacts.findIndex(
          (window: IAutoMovieMotionHumanContactWindow): boolean =>
            window.part.endsWith("Hand"),
        ),
      )) * duration,
    },
    { name: "relax", time: duration },
  ];
  /*
   * Read the current wheel angle and its interpolated support root.
   */
  function carried(t: number): IAutoMovieMotionHumanPosture {
    const angle: number = 360 * share(t / duration);
    return { ...shaped(angle), root: rolling.root(angle) };
  }
  // The bearing hands and feet laid where they came down, not turned with
  // the rigid shape, the hands in the T-shape: the first along the travel,
  // the second toward the way the body faces (`GymnasticsWheelPlants`).
  const pointAt = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: standing.yaw,
  });
  // A foot rolled past the ankle's range bears on its forefoot's edge.
  const borne: IAutoMovieMotionHumanContactWindow[] = edgeGymnasticsWheelFeet(
    body,
    contacts,
    duration,
    carried,
  );
  const lay: ReturnType<typeof prepareGymnasticsWheelPlants> = prepareGymnasticsWheelPlants(
    body,
    borne,
    duration,
    carried,
    {
      first: pointAt({ x: -sign, y: 0, z: 0 }),
      second: pointAt({ x: 0, y: 0, z: 1 }),
    },
  );
  function turning(t: number): IAutoMovieMotionHumanPosture {
    return lay(carried(t), t);
  }
  /*
   * The landing shape restarts at zero angle on the final support row.
   */
  const landed: IAutoMovieMotionHumanPosture = lay(
    { ...shaped(360), roll: 0, root: rolling.rows.at(-1)!.root },
    duration,
  );
  // Lay the hand goals on the trajectory the displayed arms follow.
  return {
    end: duration,
    events,
    contacts: borne,
    contact: "inverted",
    posture: (t: number): IAutoMovieMotionHumanPosture =>
      t >= duration ? landed : turning(t),
  };
}

/**
 * The cartwheel's seconds when the author names none (provisional).
 */
const SECONDS: number = 1.6;

/**
 * The joints a wheel to the left bears on, the leading side first.
 */
const SPOKES: readonly Spoke[] = [
  "leftFoot",
  "rightFoot",
  "leftHand",
  "rightHand",
];

/**
 * The joints a wheel to the right bears on, the leading side first.
 */
const SPOKES_RIGHT: readonly Spoke[] = [
  "rightFoot",
  "leftFoot",
  "rightHand",
  "leftHand",
];

/**
 * A joint a wheel may bear on.
 */
type Spoke = "leftFoot" | "rightFoot" | "leftHand" | "rightHand";
