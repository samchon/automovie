import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";
import type { IWalkPoleCarriageHold } from "./IWalkPoleCarriageHold";
import { type IWalkPoleFramePlant } from "../pole-vault/IWalkPoleFramePlant";
import { type IWalkPoleFramePole } from "../pole-vault/IWalkPoleFramePole";
import { WALK_POLE_CARRIAGE_CARRY } from "./WALK_POLE_CARRIAGE_CARRY";
import { prepareWalkPoleCarriageLine as prepareLine } from "./prepareWalkPoleCarriageLine";
import { walkPoleCarriageDegrees as degrees } from "./walkPoleCarriageDegrees";
import { walkPoleCarriageRadians as radians } from "./walkPoleCarriageRadians";
import { walkPoleFrame } from "../../compose/locomotion/walkPoleFrame";
import { walkPoleFrameNeutral } from "./walkPoleFrameNeutral";
import { walkPoleFramePlant } from "../pole-vault/walkPoleFramePlant";

/*
 * The props carried long as the action enters.
 * Parameter context: The action's context.
 * Parameter events: The walk's events, in seconds from its start.
 * Parameter duration: The walk's seconds.
 * Returns: The carried props; none when no hand holds a prop whose end would
 * reach the floor hanging.
 */
export function prepareWalkPoleCarriage(
  context: Pick<
    IAutoMovieMotionHumanActionContext,
    "body" | "entry" | "prop" | "cut"
  >,
  events: readonly IAutoMovieMotionEvent[],
  duration: number,
): IWalkPoleCarriageHold[] {
  const out: IWalkPoleCarriageHold[] = [];
  const { left, right }: IAutoMovieMotionHumanActionContext["entry"]["holds"] =
    context.entry.holds;
  for (const prop of [right, left === right ? undefined : left]) {
    if (prop === undefined) continue;
    const plant: IAutoMovieMotionHumanActionContext.ICut["plant"] =
      context.cut?.plant?.prop === prop ? context.cut.plant : undefined;
    const pole: IWalkPoleFramePole | undefined = walkPoleFrame(
      context,
      prop,
      plant?.end ?? "tip",
    );
    if (pole === undefined) continue;
    const carrying: AutoMovieHumanSide = pole.hands[0]!.side;
    const ofLeft: boolean = carrying === "left";
    const wrist: "leftHand" | "rightHand" = ofLeft ? "leftHand" : "rightHand";
    // The carrying hand's height above the floor hanging at rest, where
    // the walk's swing carries it.
    const hanging: number =
      context.body.rest[AutoMovieEngineBoneIndex[wrist]]!.y -
      context.body.rest[
        ofLeft
          ? AutoMovieEngineBoneIndex.leftFoot
          : AutoMovieEngineBoneIndex.rightFoot
      ]!.y +
      context.body.measure.ankleHeight;
    if (pole.length <= hanging) continue;

    // The carrying arm at the hip: the upper arm hanging, the elbow a
    // right angle so the forearm points ahead; the shoulders on the
    // entry's trunk.
    const heading: IAutoMovieQuaternion = humanFrameTurn(
      context.entry.posture.yaw,
    );
    const root: IAutoMovieVector3 = context.entry.posture.root;
    const local: (point: IAutoMovieVector3) => IAutoMovieVector3 = prepareLocal(
      heading,
      root,
    );
    const bones: IAutoMovieResolvedBones = prepareResolveHumanTrunk(
      context.body,
      ["leftUpperArm", "rightUpperArm", wrist],
    )(context.entry.posture, {
      ...context.entry.posture.joints,
      ...(ofLeft
        ? {
            leftUpperArm: [0, 0, 0],
            leftLowerArm: [RIGHT, 0, 0],
            leftHand: [0, 0, 0],
          }
        : {
            rightUpperArm: [0, 0, 0],
            rightLowerArm: [RIGHT, 0, 0],
            rightHand: [0, 0, 0],
          }),
    });
    const hand: IAutoMovieResolvedBone =
      bones[AutoMovieEngineBoneIndex[wrist]]!;
    const grip: IAutoMovieVector3 = local(
      AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          hand.worldRotation,
          pole.hands[0]!.socket,
        ),
      ),
    );
    const shoulders: IWalkPoleCarriageHold["shoulders"] = {
      left: local(bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition),
      right: local(
        bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
      ),
    };

    // The lower hand ahead of the trunk's middle, as far across as its
    // grip's distance along the line reaches at the carry.
    const level: number =
      pole.fulcrum * Math.cos(radians(WALK_POLE_CARRIAGE_CARRY));
    const across: number =
      level > 0 ? degrees(Math.asin(Math.min(1, Math.abs(grip.x) / level))) : 0;
    const fulcrum: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      grip,
      AutoMovieEngineVector3.scale(
        prepareLine(carrying)(WALK_POLE_CARRIAGE_CARRY, across),
        pole.fulcrum,
      ),
    );

    // The plant's elevation: the vault's straight top arm at the grip's
    // neutral angle to the pole, its end on the floor
    // (`walkPoleFrame.plant`).
    const time: number | undefined =
      plant === undefined ? undefined : cutAt(context.cut!, events, duration);
    const planted: IWalkPoleFramePlant | undefined =
      plant === undefined
        ? undefined
        : walkPoleFramePlant(
            root.y + (ofLeft ? shoulders.left : shoulders.right).y,
            context.body.measure.upperArm + context.body.measure.forearm,
            pole.length,
            walkPoleFrameNeutral(pole),
            plant.lean,
          );
    out.push({
      pole,
      shoulders,
      fulcrum,
      across,
      ...(time === undefined || planted === undefined
        ? {}
        : { drop: { time, elevation: planted.pole } }),
    });
  }
  return out;
}

/*
 * A right angle, degrees: the carrying elbow's flexion, the forearm forward.
 */
const RIGHT: number = 90;

/*
 * A world point in a heading's frame from a root.
 */
function prepareLocal(
  heading: IAutoMovieQuaternion,
  root: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heading);
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, root),
    );
}

/*
 * The walk's second of a cut at its own event or share, or undefined when the
 * event is not the walk's.
 */
function cutAt(
  cut: IAutoMovieMotionHumanActionContext.ICut,
  events: readonly IAutoMovieMotionEvent[],
  duration: number,
): number | undefined {
  if (cut.ratio !== undefined) return cut.ratio * duration;
  const found: IAutoMovieMotionEvent | undefined = events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === cut.event,
  );
  return found === undefined ? undefined : found.time;
}
