import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanArmTargetTarget,
} from "../arm-targeting/prepareHumanArmTargetTarget";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { preparePlaceHumanHandSurface } from "../hand-placement/preparePlaceHumanHandSurface";
import type {
  IHumanHandTargetEmitter as ITargetEmitter,
} from "./IHumanHandTargetEmitter";
import type {
  IHumanHandTargetPosture as IPosture,
} from "./IHumanHandTargetPosture";
import { fitHumanHandleAxis } from "./fitHumanHandleAxis";
import {
  prepareAssembleHumanHandTarget,
} from "./prepareAssembleHumanHandTarget";
import { prepareHumanHandAlignment } from "./prepareHumanHandAlignment";
import {
  prepareOrientedHumanHandTarget as prepareOriented,
} from "./prepareOrientedHumanHandTarget";

/**
 * Prepare one fixed surface for changing world places and headings. The
 * target reader retains the original actual preset/default Bend and lazy
 * wrist admission; the wrist reader computes only actual alignment and rigid
 * placement for a reach observation that never consumes Bend. Both share one
 * lazily copied body-local surface and rest alignment; the frame reader
 * exposes their actual rotation and lazy placement for catch ranks that
 * correct a glove pocket before placing the wrist. Every query evaluates its
 * current normal, explicit/default forward, world point and posture, without
 * retaining a target or solved result. Returned wrist points/rotations are
 * fresh, while target points remain borrowed as before; the owner releases
 * fixed geometry with its plan.
 */
export function prepareHumanHandMovingTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  options: IAutoMovieMotionHumanTarget.IHand = {},
  gripRadius?: number,
  gripLength?: number,
): IHumanHandTargetPrepareMovingResult {
  const fixed: IAutoMovieMotionHumanTarget.IHand = structuredClone(options);
  const surface: IAutoMovieMotionHumanHand.Surface = fixed.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = fixed.shape ?? "relaxed";
  const socket: IAutoMovieMotionHumanHand.IFrame = structuredClone(
    humanHandPrepareOffset(body, side, surface, shape)(),
  );
  // The grip socket is the centre of a stock handle. Keep its skin
  // contact fixed when the articulated handle has another radius.
  const local: IAutoMovieMotionHumanHand.IFrame =
    surface !== "grip" || gripRadius === undefined
      ? socket
      : {
          ...socket,
          point: fitHumanHandleAxis(body, side, socket, gripRadius, gripLength),
        };
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(
    prepareHumanHandAlignment(local),
  );
  const wrist: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  const emit: ITargetEmitter = prepareHumanArmTargetTarget(
    body,
    side,
    surface,
    shape,
    local.point,
  );
  const assemble: ReturnType<typeof prepareAssembleHumanHandTarget> =
    prepareAssembleHumanHandTarget(body, side, fixed, surface, shape, emit);
  const frame: ReturnType<typeof prepareHumanHandMovingTarget>["frame"] = (
    posture: IPosture,
    normal: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ): IHumanHandTargetPrepareMovingFrameResult => {
    const rotation: IAutoMovieQuaternion = orient(
      posture,
      AutoMovieCoreVector3.scale(AutoMovieCoreVector3.normalize(normal), -1),
      forward ?? fixed.forward,
    );
    return {
      rotation,
      place: (point: IAutoMovieVector3): IAutoMovieMotionHumanHand.IWrist =>
        wrist(point, rotation),
    };
  };
  return {
    emit,
    frame,
    target: (
      posture: IPosture,
      place: Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        HumanHandTargetPrepareMovingPlace
      >,
      forward?: IAutoMovieVector3,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const current: ReturnType<typeof frame> = frame(
        posture,
        place.normal,
        forward,
      );
      return assemble(
        posture,
        place.point,
        current.rotation,
        (): IAutoMovieVector3 => current.place(place.point).point,
      );
    },
    wrist: (
      posture: IPosture,
      place: Pick<
        IAutoMovieMotionHumanTarget.IPlace,
        HumanHandTargetPrepareMovingPlace2
      >,
      forward?: IAutoMovieVector3,
    ): IAutoMovieMotionHumanHand.IWrist => {
      return frame(posture, place.normal, forward).place(place.point);
    },
  };
}

/**
 * The alternatives of `HumanHandTargetPrepareMovingPlace2`'s site.
 */
type HumanHandTargetPrepareMovingPlace2 = "point" | "normal";

/**
 * The alternatives of `HumanHandTargetPrepareMovingPlace`'s site.
 */
type HumanHandTargetPrepareMovingPlace = "point" | "normal";

/**
 * The record of `IHumanHandTargetPrepareMovingResult`'s site.
 */
type IHumanHandTargetPrepareMovingResult = {
  emit: ITargetEmitter;
  frame: (
    posture: IPosture,
    normal: IAutoMovieVector3,
    forward?: IAutoMovieVector3,
  ) => IHumanHandTargetPrepareMovingFrameResult;
  target: (
    posture: IPosture,
    place: Pick<
      IAutoMovieMotionHumanTarget.IPlace,
      HumanHandTargetPrepareMovingTargetPlaceResult
    >,
    forward?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  wrist: (
    posture: IPosture,
    place: Pick<
      IAutoMovieMotionHumanTarget.IPlace,
      HumanHandTargetPrepareMovingWristPlaceResult
    >,
    forward?: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanHand.IWrist;
};

/**
 * The alternatives of `HumanHandTargetPrepareMovingWristPlaceResult`'s site.
 */
type HumanHandTargetPrepareMovingWristPlaceResult = "point" | "normal";

/**
 * The alternatives of `HumanHandTargetPrepareMovingTargetPlaceResult`'s site.
 */
type HumanHandTargetPrepareMovingTargetPlaceResult = "point" | "normal";

/**
 * The record of `IHumanHandTargetPrepareMovingFrameResult`'s site.
 */
type IHumanHandTargetPrepareMovingFrameResult = {
  rotation: IAutoMovieQuaternion;
  place: (point: IAutoMovieVector3) => IAutoMovieMotionHumanHand.IWrist;
};
