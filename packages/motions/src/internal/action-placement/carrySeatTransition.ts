import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMoviePose,
} from "@automovie/interface";

import type { ITransitionWindow } from "./ITransitionWindow";
import type { Offset } from "./Offset";

/**
 * Keep the authored root while a seat carries it across the whole blend. Joints
 * still take the ordinary transition offset. A seat staged in world coordinates
 * may pass to a moving prop when the two roots meet at the cut.
 */
export function carrySeatTransition(
  entry: Pick<IAutoMovieMotionHumanEntryState, "base" | "supports">,
  window: ITransitionWindow,
  decay: Offset,
): Offset {
  if (entry.base.kind !== "seated") return decay;
  const previous: IAutoMovieMotionHumanEntryState.ISupport["support"] | undefined =
    entry.supports.find(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === "seat" && contact.kind === "seat",
    )?.support;
  if (previous === undefined) return decay;
  const { sourceRoot: first, targetRoot: next }: ITransitionWindow = window;
  const carried: boolean = window.contacts.some(
    (contact: IAutoMovieMotionHumanPreparedContact): boolean => {
      if (
        contact.part !== "seat" ||
        contact.kind !== "seat" ||
        contact.support.kind !== "prop" ||
        contact.start > window.start ||
        contact.end < window.end
      )
        return false;
      if (previous.kind === "ground")
        return (
          first !== undefined &&
          next !== undefined &&
          first.x === next.x &&
          first.y === next.y &&
          first.z === next.z
        );
      return (
        previous.kind === "prop" &&
        previous.subject === contact.support.subject &&
        (previous.point === undefined ||
          contact.support.point === undefined ||
          previous.point === contact.support.point)
      );
    },
  );
  return carried
    ? (elapsed: number, pose: IAutoMoviePose): IAutoMoviePose => ({
        ...decay(elapsed, pose),
        root: pose.root,
      })
    : decay;
}
