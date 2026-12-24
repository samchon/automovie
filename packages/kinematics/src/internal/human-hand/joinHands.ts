import {
  AutoMovieGeometryRigidTransform as Rigid,
  type AutoMovieGeometryPhysics as Physics,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanHand as Hand,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IJoiningClosure } from "../finger-joining/IJoiningClosure";
import { closeJoinedHand } from "../finger-joining/closeJoinedHand";
import { coreObstacle } from "../finger-joining/coreObstacle";
import { joinFingers } from "../finger-joining/joinFingers";
import { sameStructure } from "../human-goals/sameStructure";
import { motionFailure } from "../motion/motionFailure";
import type { IHandJoinings } from "./IHandJoinings";

/**
 * Close the fingers of a hand with those of another hand.
 *
 * Fingers that lie together round the other hand need no place of their own, so the
 * plain grip closes them and the answer is null.
 *
 * The hand that closes first leaves its fingers where the other hand will meet them.
 * Its gap is therefore zero until the other one lies there too.
 *
 * @param props.distance Metres from a segment in the world to the other hand without its digits.
 */
export function joinHands(props: {
  readonly action: string;
  readonly joining: Hand.Joining;
  readonly hold: IAutoMovieMotionInterval;
  readonly hand: IPlacedHand;
  readonly other: IPlacedHand;
  readonly thumbed: boolean;
  readonly distance: Physics.SegmentDistance;
  readonly joinings: IHandJoinings;
}): IAutoMovieResult<Pick<IJoiningClosure, "closed" | "open" | "gap"> | null, IAutoMovieCompilerFinding, null> {
  const { action, joining, hold, hand, other, joinings } = props;
  const answer: Hand.Joining | undefined = joinings.stated(
    other.performer,
    other.side,
    hold,
  );
  if (answer && !sameStructure(answer, joining))
    return motionFailure("motion.hand", "conflict", answer.type, "one joining of the fingers for both hands",
      "The two hands state different joinings.", [action, "fingers"]);
  if (joining.type === "wrapped") return { success: true, value: null };
  const leads = ({ performer, side }: IPlacedHand): boolean =>
    joining.type === "interlaced" &&
      joining.first.performer === performer &&
      joining.first.side === side;
  if (joining.type === "interlaced" && !leads(hand) && !leads(other))
    return motionFailure("motion.hand", "reference", joining.first.performer, "one of the two joined hands",
      "The outermost index finger is on neither hand.", [action, "fingers", "first"]);
  const own = joinings.measure(hand.performer, hand.side);
  if (!own.success) return own;
  const met = joinings.measure(other.performer, other.side);
  if (!met.success) return met;
  const frame: Frame = Rigid.prepareRelative(hand.frame)(other.frame);
  const room = joinFingers(joining, own.value, met.value, frame, leads(hand));
  if (!room.success)
    return { ...room, errors: room.errors.map((error) => ({ ...error, segments: [action, ...error.segments] })) };
  const lying = joinings.lying(other.performer, other.side, hold);
  const place = Rigid.preparePoint(hand.frame);
  const { closed, open, gap, cores } = closeJoinedHand(
    own.value,
    room.value,
    { distance: (a, b) => props.distance(place(a), place(b)) },
    lying && coreObstacle(lying, frame),
    props.thumbed,
  );
  joinings.lay(hand.performer, hand.side, hold, cores);
  return { success: true, value: { closed, open, gap: lying ? gap : 0 } };
}

interface IPlacedHand {
  readonly performer: string;
  readonly side: AutoMovieHumanSide;
  /** The hand bone in the world as the fingers close. */
  readonly frame: Frame;
}
