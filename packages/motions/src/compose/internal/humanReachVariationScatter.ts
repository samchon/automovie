import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { HUMAN_REACH_VARIATION_LEAST } from "./HUMAN_REACH_VARIATION_LEAST";
import { humanReachVariationKey } from "./humanReachVariationKey";
import { humanReachVariationWidth } from "./humanReachVariationWidth";
import { scaleHumanReachVariation } from "./scaleHumanReachVariation";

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
export function humanReachVariationScatter(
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
  if (distance < HUMAN_REACH_VARIATION_LEAST) return ZERO;
  const direction: IAutoMovieVector3 = scaleHumanReachVariation(move, distance);
  const room: number | undefined = humanReachVariationWidth(props.goal, props.rotation, direction);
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
      key: `${humanReachVariationKey(props.goal)}.scatter/${props.channel}`,
      deviation: accurate.scatter,
      bound: room / 2,
      dimensions: 1,
    });
  props.variations.push(drawn.use);
  return AutoMovieEngineVector3.scale(direction, drawn.offset[0]!);
}

/*
 * No offset.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
