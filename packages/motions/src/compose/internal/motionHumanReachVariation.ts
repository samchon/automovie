import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";

/*
 * How a reach varies with the performer, the hooks `AutoMovieMotionHumanReach`
 * reads (spec §2.11d): an aimed move's progress as submovements, and a goal's
 * endpoint scattered within its tolerance. Feasibility is never judged here:
 * the owner judges every goal on its nominal value, and the variation only
 * moves the trajectory inside what the goal admits, so no refusal depends on the
 * seed.
 */
export namespace motionHumanReachVariation {
  /*
   * An aimed move's progress over its share of time: the performer's
   * submovements toward a goal (`AutoMovieMotionHumanVariation.submovements`),
   * keyed `reach.<effector>`, over the move's distance and the goal's width
   * along it. A move of no length is minimum-jerk.
   * Parameter context: The occurrence's context.
   * Parameter props: The goal, the move's two ends, its duration and the uses.
   * Returns: The progress, 0 at share 0 and 1 at share 1.
   */
  export function aimed(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      goal: IAutoMovieMotionHumanEffectorGoal;
      rotation: IAutoMovieQuaternion;
      from: IAutoMovieVector3;
      to: IAutoMovieVector3;
      seconds: number;
      uses: IAutoMovieMotionHumanDefault.IUse[];
      variations: IAutoMovieMotionHumanVariation.IUse[];
    },
  ): (share: number) => number {
    const move: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      props.to,
      props.from,
    );
    const distance: number = AutoMovieEngineVector3.length(move);
    if (distance < LEAST || !(props.seconds > 0))
      return AutoMovieEngineMotionSampling.minimumJerkShare;
    const target: number =
      width(props.goal, props.rotation, scaled(move, distance)) ??
      2 * point(context, props.uses);
    const movement: IAutoMovieMotionHumanVariation.IMovement =
      AutoMovieMotionHumanVariation.submovements(context, {
        key: key(props.goal),
        distance,
        target,
        seconds: props.seconds,
      });
    props.variations.push(...movement.uses);
    return (share: number): number => movement.progress(share);
  }

  /*
   * A goal's endpoint scatter: the performer's aimed scatter for the move
   * (`AutoMovieMotionHumanVariation.accuracy`) drawn as one truncated
   * component along the move (`AutoMovieMotionHumanVariation.offset`), its
   * spread shrunk until it fits half the goal's tolerance along the move, so
   * no draw piles up at the bound. A goal with no tolerance, or a move of no
   * length, is not scattered.
   * Parameter context: The occurrence's context.
   * Parameter props: The goal, the target frame's turn, the move's ends, the
   *   draw's channel and the variations' uses.
   * Returns: The world offset of the endpoint, metres.
   */
  export function scatter(
    context: IAutoMovieMotionHumanActionContext,
    props: {
      goal: IAutoMovieMotionHumanEffectorGoal;
      rotation: IAutoMovieQuaternion;
      from: IAutoMovieVector3;
      to: IAutoMovieVector3;
      channel: string;
      variations: IAutoMovieMotionHumanVariation.IUse[];
    },
  ): IAutoMovieVector3 {
    const move: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      props.to,
      props.from,
    );
    const distance: number = AutoMovieEngineVector3.length(move);
    if (distance < LEAST) return ZERO;
    const direction: IAutoMovieVector3 = scaled(move, distance);
    const room: number | undefined = width(props.goal, props.rotation, direction);
    if (room === undefined) return ZERO;
    const accurate: IAutoMovieMotionHumanVariation.IAccurate =
      AutoMovieMotionHumanVariation.accuracy(context, {
        distance,
        target: room,
      });
    props.variations.push(...accurate.uses);
    // One truncated component along the move, its spread shrunk until it
    // fits half the tolerance's width, so no draw piles up at the bound.
    const drawn: IAutoMovieMotionHumanVariation.IOffsetted =
      AutoMovieMotionHumanVariation.offset(context, {
        key: `${key(props.goal)}.scatter/${props.channel}`,
        deviation: accurate.scatter,
        bound: room / 2,
        dimensions: 1,
      });
    props.variations.push(drawn.use);
    return AutoMovieEngineVector3.scale(direction, drawn.offset[0]!);
  }

  /*
   * The variation key of a goal: `reach.<effector>`.
   */
  export function key(goal: IAutoMovieMotionHumanEffectorGoal): string {
    return `reach.${goal.effector.type}`;
  }
}

/*
 * The shortest move a variation reads, metres.
 */
const LEAST: number = 1e-6;

/*
 * No offset.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * A vector divided by its length.
 */
function scaled(v: IAutoMovieVector3, length: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(v, 1 / length);
}

/*
 * The goal's positional tolerance's width along a world direction: a ball's
 * diameter, or a box's extent along the direction in the target frame; none
 * for a goal that states no positional tolerance.
 */
function width(
  goal: IAutoMovieMotionHumanEffectorGoal,
  rotation: IAutoMovieQuaternion,
  direction: IAutoMovieVector3,
): number | undefined {
  const position = goal.tolerance?.position;
  if (position === undefined) return undefined;
  if (position.type === "ball") return 2 * position.radius;
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
    direction,
  );
  return (
    Math.abs(local.x) * (position.upper.x - position.lower.x) +
    Math.abs(local.y) * (position.upper.y - position.lower.y) +
    Math.abs(local.z) * (position.upper.z - position.lower.z)
  );
}

/*
 * The default point tolerance's radius, its use recorded.
 */
function point(
  context: IAutoMovieMotionHumanActionContext,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key: "contact.point" });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}
