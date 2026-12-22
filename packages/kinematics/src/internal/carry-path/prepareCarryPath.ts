import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IFrameKey } from "../human-custody/IFrameKey";
import type { IHold } from "../human-custody/IHold";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { motionFailure } from "../motion/motionFailure";

/**
 * Move a held prop through keys that are stated in the frame of something else, such
 * as a tray that is served to a person who walks.
 *
 * The prop follows that frame at every instant, so between two keys only its way
 * within the frame is a movement of its own. Once the keys have ended the hand
 * carries it with the body.
 *
 * @param parent The frame of the keys.
 * @param entry The prop in the world at the first key.
 * @param keys The prop in the parent frame.
 * @param kept The spans in which the prop is at its stated place.
 * @param on What carries the parent, where that is a body.
 */
export function prepareCarryPath(
  context: ICustodyAction,
  hold: IHold,
  parent: Target,
  entry: Frame,
  keys: readonly IFrameKey[],
  kept: readonly IAutoMovieMotionInterval[],
  on?: IBodyMount,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { row: { performer, action, interval }, base } = context;
  const { prop, paths } = hold;
  const read = prepareRigidPath(keys);
  const start: number | undefined = keys[0]?.time;
  const stop: number | undefined = keys.at(-1)?.time;
  const previous = paths.at(-1);
  if (!read || start === undefined || stop === undefined || start < interval.start || stop > interval.end ||
      (previous && previous.stop > start))
    return motionFailure("motion.custody", "timing", prop, "strictly ordered keys inside the action",
      "The prop path overlaps another move or leaves its clock.");
  const at = (second: number, owner: Reader.ISubject): ReturnType<ICustodyAction["resolve"]> => {
    const frame = context.resolve(parent, entry, prop, owner, second);
    return frame.success ? { success: true, value: Rigid.prepareCompose(frame.value)(read(second)) } : frame;
  };
  const closing: Reader.ISubject | undefined = base(performer, { filmSecond: stop, side: "left" });
  if (!closing) return motionFailure("motion.custody", "reference", performer, "the performer at the last key",
    "A carried pose needs its moving frame.");
  const last = at(stop, closing);
  if (!last.success) return last;
  const carried: Frame = Rigid.prepareRelative(closing.root)(last.value);
  paths.push({ action, start, stop, kept, on, at(second, owner) {
    if (second > stop) return Rigid.prepareCompose(owner.root)(carried);
    const placed = at(second, owner);
    // The same frame has been read at the last key.
    if (!placed.success) throw new Error(placed.errors[0]!.reason);
    return placed.value;
  } });
  return { success: true, value: null };
}
