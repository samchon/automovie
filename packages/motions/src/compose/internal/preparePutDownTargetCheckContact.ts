import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { STRIKING_ROLL_LIMITS } from "../../internal/striking-held/STRIKING_ROLL_LIMITS";
import { preparePutDownTargetRequireRigid } from "./preparePutDownTargetRequireRigid";
import { preparePutDownTargetSocketFrame } from "./preparePutDownTargetSocketFrame";
import { preparePutDownTargetWorldSocket } from "./preparePutDownTargetWorldSocket";

/*
 * The rigid frame a prop is set on: a bone of the performer or another prop's
 * socket. The placement and the grasp chosen for it read this same frame, with
 * both sockets posed by their articulations at the entry.
 */
/*
 * Check the source socket's displayed fit at the moving transfer.
 * Parameter context: The receiving socket and film clock.
 * Parameter side: The hand carrying the source.
 * Parameter offset: The source prop frame kept in the wrist bone.
 * Returns: The check of the placement plan's contact posture at the seconds
 * from placement entry to transfer.
 * If the fitted source exceeds the position or
 * attitude bound.
 */
export function preparePutDownTargetCheckContact(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  side: AutoMovieHumanSide,
  offset: IAutoMovieRigidTransform,
): (posture: IAutoMovieMotionHumanPosture, t: number) => void {
  const { body, params } = context;
  const onto: IAutoMovieMotionHumanPutDown.IParamsOnto = params.onto!;
  const rigid: (frame: IAutoMovieRigidTransform, t: number) => void =
    preparePutDownTargetRequireRigid(params.prop);
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const via: ((t: number) => IAutoMovieRigidTransform) | undefined =
    onto.via === undefined
      ? undefined
      : preparePutDownTargetSocketFrame(context.prop(params.prop), onto.via);
  const socket: (t: number) => IAutoMovieRigidTransform =
    preparePutDownTargetWorldSocket(context.prop(onto.prop), onto.point);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  return (posture: IAutoMovieMotionHumanPosture, t: number): void => {
    rigid(offset, context.offset);
    const prop: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(
        AutoMovieEngineRigidTransform.bone(
          posed(resolve(posture).pose)[hand]!,
        ),
      )(offset);
    const filmTime: number = context.offset + t;
    const source: IAutoMovieRigidTransform =
      via === undefined
        ? prop
        : AutoMovieEngineRigidTransform.prepareCompose(prop)(via(filmTime));
    check(source, socket(filmTime));
  };
}

/*
 * Refuse a fitted source past the position or the attitude bound.
 */
function check(
  source: IAutoMovieRigidTransform,
  target: IAutoMovieRigidTransform,
): void {
  const missed: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(source.position, target.position),
  );
  if (missed > STRIKING_ROLL_LIMITS.MISS)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "onto",
      value: missed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: STRIKING_ROLL_LIMITS.MISS,
        unit: "m",
      },
      reason:
        "the fitted hand cannot align the held socket at the moving transfer",
      fix: "take a grasp that aligns both sockets, or bring the carrier closer",
    });

  // Use the 15-degree alignment bound of the static aperture placement specification.
  const angle: number =
    (AutoMovieEngineQuaternion.angle(source.rotation, target.rotation) * 180) /
    Math.PI;
  if (angle > 15)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "onto",
      value: angle,
      feasible: { kind: "range", minimum: 0, maximum: 15, unit: "deg" },
      reason:
        "the fitted source and receiving socket attitudes differ at the moving transfer",
      fix: "take a grasp that aligns the socket attitudes, or turn the carrier",
    });
}
