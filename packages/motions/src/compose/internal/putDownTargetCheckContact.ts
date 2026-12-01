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
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { putDownTargetSocketFrame } from "./putDownTargetSocketFrame";
import { putDownTargetWorldSocket } from "./putDownTargetWorldSocket";
import { putDownTargetRequireRigid } from "./putDownTargetRequireRigid";

/*
 * The rigid frame a prop is set on: a bone of the performer or another prop's
 * socket. The placement and the grasp chosen for it read this same frame, with
 * both sockets posed by their articulations at the entry.
 */
/*
 * Check the source socket's displayed fit at the moving transfer.
 * Parameter context: The receiving socket and film clock.
 * Parameter posture: The placement plan's contact posture.
 * Parameter side: The hand carrying the source.
 * Parameter offset: The source prop frame kept in the wrist bone.
 * Parameter seconds: Seconds from placement entry to transfer.
 * If the fitted source exceeds the position or
 * attitude bound.
 */
export function putDownTargetCheckContact(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  offset: IAutoMovieRigidTransform,
  seconds: number,
): void {
  const { body } = context;
  const onto: IAutoMovieMotionHumanPutDown.IParamsOnto = context.params.onto!;
  const time: number = context.start + seconds;
  putDownTargetRequireRigid(offset, context.params.prop, context.start);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    poseBones(body, resolveHumanPosture(body, posture).pose)[
      AutoMovieEngineBoneIndex[`${side}Hand`]
    ]!,
  );
  const prop: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
    wrist,
    offset,
  );
  const source: IAutoMovieRigidTransform =
    onto.via === undefined
      ? prop
      : AutoMovieEngineRigidTransform.compose(
          prop,
          putDownTargetSocketFrame(
            context.prop(context.params.prop),
            onto.via,
            time,
          ),
        );
  const target: IAutoMovieRigidTransform = putDownTargetWorldSocket(
    context.prop(onto.prop),
    onto.point,
    time,
  );
  const missed: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(source.position, target.position),
  );
  if (missed > StrikingRoll.MISS)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "onto",
      value: missed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: StrikingRoll.MISS,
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
