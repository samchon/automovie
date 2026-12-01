import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanArmCarryCarried } from "../../compose/internal/AutoMovieMotionHumanArmCarry";
import { prepareHumanArmTargetSurfaceGoal } from "../../compose/internal/AutoMovieMotionHumanArmTarget";
import { HumanHand } from "../../posture/internal/HumanHand";
import { handReach } from "./handReach";
import { palmSagitta } from "./palmSagitta";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/*
 * A palm carried from the angles the arm held onto its own thigh just above the
 * knee, the hand support of a low posture: the frame owner's `aboveKnee` place
 * (Kingma, Faber and van Dieen 2016), read live on the posture the action has
 * placed, the palm laid on it face down along the thigh toward the knee and
 * stood off by its colliders' reach past it and the thigh's curve under its
 * sides (`palmSagitta`), so its thumb and little finger clear the thigh too.
 * Parameter context: The action's context.
 * Parameter side: The hand and thigh.
 * Parameter rest: The arm's angles at weight 0.
 * Parameter duration: The action's duration, seconds; the arm is written over all
 * of it.
 * Parameter weight: How far the palm is on the thigh at a second, in [0, 1].
 * Parameter span: The reach, hold and return instants, when the caller has them.
 * Parameter group: The other arm on the same body.
 * Parameter apart: Whether the grouped arms remain on their own sides.
 * Parameter normal: `up` presses the palm straight down (the place's +Y world
 * up), `surface` lays it on the skin.
 * Parameter segmentShare: Position from hip to knee for a different contact
 * on the front of the thigh. Absent uses the usual `aboveKnee` site.
 * Returns: The primitive, on the arm's channel.
 */
export function braceOnThigh(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  rest: IAutoMovieMotionHumanArmAngles.IAngles,
  duration: number,
  weight: (seconds: number) => number,
  span?: IAutoMovieMotionHumanArmPlanned.ISpan,
  group?: IAutoMovieMotionHumanArmPlanned.ITogether,
  apart: boolean = true,
  normal: "surface" | "up" = "surface",
  segmentShare?: number,
): IAutoMovieMotionHumanPrimitive {
  const body = context.body;
  const brace: braceOnThigh.Read = braceOnThigh.palm(
    context,
    side,
    normal,
    segmentShare,
  );
  const goal: ReturnType<
    typeof prepareHumanArmTargetSurfaceGoal
  > = prepareHumanArmTargetSurfaceGoal(
    body,
    side,
    "palm",
    "flat",
  );
  return humanArmCarryCarried({
    body,
    side,
    from: 0,
    to: duration,
    rest,
    weight,
    ...(span === undefined ? {} : { span, on: `${side}UpperLeg` }),
    ...(group === undefined
      ? {}
      : apart
        ? { beside: group }
        : { together: group }),
    goal: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieHumanLimbGoal => {
      const laid: braceOnThigh.IBrace = brace(posture, seconds);
      return goal({
        point: laid.point,
        rotation: laid.rotation,
        bend: AutoMovieEngineVector3.addScaled(
          AutoMovieMotionHumanBend.hang(body, posture, side),
          laid.normal,
          body.measure.forearmRadius,
        ),
      });
    },
  });
}

export namespace braceOnThigh {
  /*
   * The palm laid on the thigh at a posture and an action second.
   */
  export interface IBrace {
    /* The palm surface's point, world metres, stood off the skin. */
    point: IAutoMovieVector3;

    /* The hand's rotation laying the palm face down along the thigh. */
    rotation: IAutoMovieQuaternion;

    /* The place's +Y: the skin's outward normal, or world up. */
    normal: IAutoMovieVector3;
  }

  /*
   * A reader of the braced palm on a posture at an action second.
   */
  export type Read = (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IBrace;

  /*
   * The braced palm's reader for one hand: the `aboveKnee` place read on the
   * posture, the palm stood off it by its colliders' reach and the thigh's
   * curve, turned face down along the thigh toward the knee. The standoff is
   * prepared once.
   * Parameter context: The action's context.
   * Parameter side: The hand and thigh.
   * Parameter normal: The place's normal: the skin's, or world up.
   * Parameter segmentShare: The prepared alternative site on the thigh.
   * Returns: The reader.
   */
  export function palm(
    context: IAutoMovieMotionHumanActionContext,
    side: AutoMovieHumanSide,
    normal: "surface" | "up",
    segmentShare?: number,
  ): Read {
    const body = context.body;
    const hand: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
      body,
      side,
      "palm",
      "flat",
    );
    const neutral: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const standoff: number =
      Math.max(
        0,
        handReach(
          body,
          neutral,
          side,
          AutoMovieEngineQuaternion.identity(),
          "palm",
          "flat",
        )(hand.normal),
      ) + palmSagitta(body);
    const target: IAutoMovieMotionFrameTarget =
      segmentShare === undefined
        ? { type: "place", name: "aboveKnee", side, normal }
        : {
            type: "segment",
            link: `${side}UpperLeg`,
            share: segmentShare,
            face: "front",
          };
    return (posture, seconds) => {
      const place: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        {
          target,
          seconds,
          before: () => posture,
        },
      );
      const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        place.rotation,
        { x: 0, y: 1, z: 0 },
      );
      return {
        point: AutoMovieEngineVector3.addScaled(place.position, out, standoff),
        rotation: alignHumanHandSurface(hand, {
          normal: AutoMovieEngineVector3.scale(out, -1),
          forward: AutoMovieEngineQuaternion.rotateVector(place.rotation, {
            x: 0,
            y: 0,
            z: 1,
          }),
        }),
        normal: out,
      };
    };
  }
}
