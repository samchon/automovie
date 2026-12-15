import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetSurfaceGoal } from "../../arm-targeting/prepareHumanArmTargetSurfaceGoal";
import { humanArmCarryCarried } from "../../arm-trajectory/humanArmCarryCarried";
import type { IBrace as IBraceOnThighBrace } from "./brace-on-thigh/IBrace";
import type { Read as BraceOnThighRead } from "./brace-on-thigh/Read";
import { preparePalm as braceOnThighPreparePalm } from "./brace-on-thigh/preparePalm";

/**
 * A palm carried from the angles the arm held onto its own thigh just above the
 * knee, the hand support of a low posture: the frame owner's `aboveKnee` place
 * (Kingma, Faber and van Dieen 2016), read live on the posture the action has
 * placed, the palm laid on it face down along the thigh toward the knee and
 * stood off by its colliders' reach past it and the thigh's curve under its
 * sides (`palmSagitta`), so its thumb and little finger clear the thigh too.
 * Parameter context: The action's context.
 * Parameter side: The hand and thigh.
 * Parameter rest: The arm's angles before reaching.
 * Parameter duration: The action's duration, seconds; the arm is written over all
 * of it.
 * Parameter weight: How far the palm is on the thigh at a second, in [0, 1].
 * Parameter span: The reach, hold and return instants, when the caller has them.
 * Parameter group: The other arm on the same body.
 * Parameter apart: Whether the grouped arms remain on their own sides.
 * Parameter normal: `up` presses the palm straight down (the place's +Y world
 * up), `surface` lays it on the skin.
 * Parameter segmentShare: Position from hip to knee for a different contact
 * on the outside of the thigh. Absent uses the usual `aboveKnee` site.
 * Parameter back: The angles after release, defaulting to the entry angles.
 * Returns: The primitive, on the arm's channel.
 */
export function braceOnThigh(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  rest: IAutoMovieMotionHumanArmAngles.IAngles,
  duration: number,
  weight: (t: number) => number,
  span?: IAutoMovieMotionHumanArmPlanned.ISpan,
  group?: IAutoMovieMotionHumanArmPlanned.ITogether,
  apart: boolean = true,
  normal: "surface" | "up" = "surface",
  segmentShare?: number,
  back?: IAutoMovieMotionHumanArmAngles.IAngles,
): IAutoMovieMotionHumanPrimitive {
  const body = context.body;
  const brace: BraceOnThighRead = braceOnThighPreparePalm(
    context,
    side,
    normal,
    segmentShare,
  );
  const goal: ReturnType<
    typeof prepareHumanArmTargetSurfaceGoal
  > = prepareHumanArmTargetSurfaceGoal(body, side, "palm", "flat");
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side);
  return humanArmCarryCarried({
    body,
    side,
    start: 0,
    end: duration,
    rest,
    ...(back === undefined ? {} : { back }),
    weight,
    ...(span === undefined ? {} : { span, on: `${side}UpperLeg` }),
    ...(group === undefined
      ? {}
      : apart
        ? { beside: group }
        : { together: group }),
    goal: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      const laid: IBraceOnThighBrace = brace(posture, t);
      return goal({
        point: laid.point,
        rotation: laid.rotation,
        bend: AutoMovieCoreVector3.addScaled(
          hang(posture),
          laid.normal,
          body.measure.forearmRadius,
        ),
      });
    },
  });
}
