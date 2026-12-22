import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustody,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { targetMount } from "../human-goals/targetMount";
import { motionFailure } from "../motion/motionFailure";
import type { IWearSeat } from "./IWearSeat";
import type { IWearTie } from "./IWearTie";
import { wearFrame } from "./wearFrame";

/**
 * Bind the tie of a worn prop to the two bones that its ends go with.
 *
 * @param props.socket The point of the prop that the tie starts from, in the prop's frame.
 * @param props.time The film second of the first bearing, at which the ends are measured.
 */
export function prepareWearTie(props: {
  readonly context: IGoalContext;
  readonly owner: Reader.ISubject;
  readonly previous: Reader.ICustody;
  readonly bond: IAutoMovieMotionHumanCustody.IBond;
  readonly seat: IWearSeat;
  readonly socket: Vector;
  readonly time: number;
}): IAutoMovieResult<Omit<IWearTie, "end">, IAutoMovieCompilerFinding, null> {
  const { context, owner, previous, bond: { to, length }, seat, socket, time } = props;
  if (length < 0 || length === Infinity) return motionFailure("motion.dressing", "range", length,
    "a finite length in metres that is not negative", "The tie has no length.", ["bond", "length"]);
  const instant: Reader.IInstant = { filmSecond: time };
  const far = wearFrame(context, owner, instant, to, previous);
  if (!far.success) return far;
  // A point along a segment goes with the bone that the segment begins at.
  const mount = targetMount(context, to.type === "segment" ? { type: "link", entity: to.entity, link: to.link } : to,
    instant, owner.id);
  const carrier: Reader.ISubject | undefined = !mount ? undefined
    : mount.performer === owner.id ? owner : context.base(mount.performer, instant);
  const bone = mount && carrier?.bones?.[Index[mount.bone]];
  if (!mount || !carrier || !bone) return motionFailure("motion.dressing", "reference", to.type,
    "a far end on a body", "Nothing in the scene carries the far end of the tie.", ["bond", "to"]);
  return { success: true, value: {
    prop: previous.prop,
    from: { performer: seat.carrier, bone: seat.bone, local: Rigid.preparePoint(seat.frame)(socket) },
    to: { performer: mount.performer, bone: mount.bone,
      local: Rigid.prepareLocalPoint(Rigid.prepareCompose(carrier.root)(Rigid.bone(bone)))(far.value.position) },
    length, start: time,
  } };
}
