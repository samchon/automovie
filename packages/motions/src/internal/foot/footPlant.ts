import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../pool-transitions/prepareLiveHumanLegGoal";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { forward } from "./forward";
import { prepareReachable } from "./prepareReachable";
import { support as supportInternal } from "./support";

/**
 * Puts a foot down on a surface and keeps it there over a window: bearing on
 * the ball, the heel, the toe or the whole sole, the sole laid along the
 * surface.
 */
export function footPlant<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  forward(props.end, start, end);
  const offset: IAutoMovieVector3 = prepareHumanFootOffset(
    context.body,
    props.side,
    props.point ?? "sole",
  )();
  const target: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target });
  const opening: IAutoMovieRigidTransform = target(start);
  const placed: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: AutoMovieEngineVector3.subtract(
      opening.position,
      AutoMovieEngineQuaternion.rotateVector(opening.rotation, offset),
    ),
    rotation: opening.rotation,
  };
  prepareReachable(context, props.side)(placed.ankle);
  const goal: IAutoMovieHumanLimbGoal = prepareHumanLegGoal(
    context.body,
    props.side,
  )(context.entry.posture, placed, true);
  const live: boolean = props.track === "live";
  const input: string = `foot.plant ${props.side} ${props.start}-${props.end}`;
  // A live goal is the same goal read in the target's frame at `from`: the
  // ankle at minus the bearing offset, the foot turned as the frame.
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(opening);
  const held: IHumanLimbKey["goal"] = live
    ? {
        ...goal,
        point: local(goal.point),
        bend: local(goal.bend),
        rotation: AutoMovieEngineQuaternion.identity(),
      }
    : { ...goal, rotation: placed.rotation };
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        body: context.body,
        limb: `${props.side}Leg`,
        ...(live ? { input } : {}),
        ...humanInfluenceKeys(
          props.phases.influence({ start: props.start, end: props.end }),
        ),
        command: "AutoMovieMotionHumanFoot.plant",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: [start, end].map(
          (time: number): IHumanLimbKey => ({
            type: "stop",
            time,
            goal: held,
            pose: context.entry.pose,
            ...(live ? { frame: target(time) } : {}),
          }),
        ),
      }),
    ],
    inputs: live ? [{ name: input, target: props.target }] : [],
    contacts: [
      {
        part: `${props.side}Foot`,
        kind: "plant",
        support: supportInternal(context, props.target),
        start: start / props.phases.end,
        end: end / props.phases.end,
      },
    ],
  });
}
