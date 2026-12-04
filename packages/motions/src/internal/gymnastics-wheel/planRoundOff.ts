import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnasticsWheel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRoundOff,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { standEntry } from "../../compose/locomotion/standEntry";
import { exerciseKeyShown } from "../exercise-keys/exerciseKeyShown";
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
import { ROUND_OFF_SNAP_DEGREES } from "./ROUND_OFF_SNAP_DEGREES";
import { prepareRoundOffLanding } from "./prepareRoundOffLanding";
import { prepareRoundOffTurn } from "./prepareRoundOffTurn";

/**
 * A round-off: a cartwheel that travels along the way the body faced, turns
 * half round about the vertical and lands on both feet at once, facing back
 * where it came from, the entry to a back handspring or a back salto.
 *
 * The body rolls as the cartwheel's wheel (`GymnasticsWheel`): the arms raised
 * wide and the legs straddled over the first `CARTWHEEL_SHAPE_DEGREES` degrees, the
 * lowest spoke bearing at every angle. On the way to the hands it turns a
 * quarter about the vertical through what bears, so the wheel rolls along the
 * heading; past the handstand it turns the second quarter about the bearing
 * hand while the legs close, so both feet come down together, knees bent to
 * take the landing. The roll is one axis and each quarter turn is another,
 * about the vertical, and the two run at once while a quarter is being made
 * (over the wheel's first `ENTRY` degrees and over `SNAP` degrees past the
 * handstand): the posture's heading turns and its roll grows in the same
 * instant, composed as heading then roll, not solved as one rotation about a
 * moving axis (is a multi-axis case, not planned here).
 *
 * The angle follows minimum-jerk progress over the seconds; nothing is
 * integrated, and no hurdle step, push off the second hand or flight before the
 * landing is shown, a first pass.
 *
 * Events: `handsDown` (the first hand bears), `inverted` (half the wheel),
 * `feetDown` (the feet bear again), `relax` (the end).
 */
export function planRoundOff(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoundOff.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
    "seconds",
    context.params.duration ?? SECONDS,
    0,
    "s",
  );
  const sign: number = context.params.lead === "right" ? 1 : -1;
  const standing: IAutoMovieMotionHumanPosture = standEntry(context);
  const wheeled: IAutoMovieMotionHumanExerciseKey.IKey =
    prepareCartwheelWheelPose(body);
  // The wheel leaves the body as the entry shows it, its stance and feet.
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const entering: ReturnType<typeof prepareExerciseKeyBlend> =
    prepareExerciseKeyBlend(exerciseKeyShown(context.entry.pose), wheeled);
  const closing: ReturnType<typeof prepareExerciseKeyBlend> =
    prepareExerciseKeyBlend(wheeled, prepareRoundOffLanding(body));

  // The heading's turn at an angle of the wheel: a quarter toward the
  // trailing side on the way to the hands, so the leading side faces the
  // heading, and a second quarter past the handstand.
  const turn: (angle: number) => number = prepareRoundOffTurn(sign);

  // The shape at an angle: the cartwheel's wheel in the first half, closing
  // to the landing shape past the handstand.
  function shaped(angle: number): IAutoMovieMotionHumanPosture {
    return {
      ...exerciseKeyPosed(
        angle <= 180
          ? entering(share(angle / CARTWHEEL_SHAPE_DEGREES))
          : closing(share((angle - 180) / ROUND_OFF_SNAP_DEGREES)),
        standing.yaw + turn(angle),
      ),
      roll: sign * angle,
    };
  }

  // The spokes: both feet, each foot, each hand, the leading hand first.
  const entered: IAutoMovieResolvedBones = preparePoseBones(body, [
    "leftFoot",
    "rightFoot",
  ])(context.entry.pose);
  const ankle: number =
    (entered[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.y +
      entered[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.y) /
    2;
  const laid: number = readGymnasticsWheelLaidHeight(body);
  const ground: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "ground",
  };
  const lead: AutoMovieHumanSide = sign < 0 ? "left" : "right";
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const spokes: IAutoMovieMotionHumanGymnasticsWheel.ISpoke[] = [
    { bones: ["leftFoot", "rightFoot"], height: ankle, support: ground },
    { bones: [`${lead}Foot`], height: ankle, support: ground },
    { bones: [`${trail}Foot`], height: ankle, support: ground },
    { bones: [`${lead}Hand`], height: laid, support: ground },
    { bones: [`${trail}Hand`], height: laid, support: ground },
  ];
  const wheel: IAutoMovieMotionHumanGymnasticsWheel.IWheel =
    prepareGymnasticsRollingWheel({
      body,
      shaped,
      spokes,
      // The root where the entry shows it, so the feet bear where they
      // stand.
      start: context.entry.pose.root?.translation ?? standing.root,
      until: 360,
      step: CARTWHEEL_SOLVE_STEP_DEGREES,
    });

  // The seconds at which the wheel reaches an angle.
  const when: ReturnType<typeof prepareGymnasticsWheelAngleTime> =
    prepareGymnasticsWheelAngleTime(360, duration);
  const contacts: IAutoMovieMotionHumanContactWindow[] =
    readGymnasticsWheelContacts(
      wheel,
      spokes,
      (angle: number): number => when(angle) / duration,
    );
  const handsDown: number =
    contacts.find((w: IAutoMovieMotionHumanContactWindow): boolean =>
      w.part.endsWith("Hand"),
    )?.start ?? 0.5;
  const feetDown: number =
    contacts.find(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.part.endsWith("Foot") && w.start > handsDown,
    )?.start ?? 1;
  const events: IAutoMovieMotionEvent[] = [
    { name: "handsDown", time: handsDown * duration },
    { name: "inverted", time: when(180) },
    { name: "feetDown", time: feetDown * duration },
    { name: "relax", time: duration },
  ];
  /*
   * Read the current wheel angle and straighten the trunk at the exit.
   */
  function carried(t: number): IAutoMovieMotionHumanPosture {
    const angle: number =
      360 * share(Math.min(duration, Math.max(0, t)) / duration);
    return {
      ...shaped(angle),
      ...(t >= duration ? { roll: 0 } : {}),
      root: wheel.root(angle),
    };
  }
  // The bearing hands and feet laid where they came down, the hands in the
  // T-shape the round-off is coached and measured in (Farana et al. 2014):
  // the first turned across the run, the second along it.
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
  // Lay the hand goals on the trajectory the displayed arms follow.
  return {
    end: duration,
    events,
    contacts: borne,
    contact: "feetDown",
    posture: (t: number): IAutoMovieMotionHumanPosture =>
      lay(carried(t), Math.min(duration, Math.max(0, t))),
  };
}

/**
 * The round-off's seconds when the author names none (provisional: quicker
 * than the cartwheel's, its rhythm of a tumbling run).
 */
const SECONDS: number = 1.2;
