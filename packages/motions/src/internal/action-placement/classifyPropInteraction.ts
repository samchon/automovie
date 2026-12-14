import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IPropRead } from "../human-performance-aim/prepare-human-context/IPropRead";

/** How a segment can affect the prop through the last frame or state read. */
export function classifyPropInteraction(
  segment: IAutoMovieMotionHumanSegment,
  read: Pick<IPropRead, "subject" | "maxFrameTime" | "maxStateTime">,
): "none" | "grip" | "opaque" {
  const subject: string = read.subject;
  const maxFrame: number = read.maxFrameTime;
  const maxState: number = read.maxStateTime;
  const { offset, motion } = segment;
  for (const launch of motion.launches)
    if (launch.prop === subject) return "opaque";
  // placeHumanDrivenProps clips each writer to the entered action. Its
  // opening frame is visible at the start, never before that instant.
  for (const track of motion.tracks)
    if (
      track.type === "prop" &&
      track.prop === subject &&
      Math.max(segment.entryTime, offset + track.start) <= Math.max(maxFrame, maxState)
    )
      return "opaque";
  for (const drive of motion.drives)
    if (drive.prop === subject) return "opaque";
  for (const mount of motion.mounts)
    if (mount.prop === subject || mount.onto === subject) return "opaque";
  for (const wear of motion.wears) if (wear.prop === subject) return "opaque";
  for (const contact of motion.contacts) {
    if (
      contact.kind !== "grip" ||
      contact.support.kind !== "prop" ||
      contact.support.subject !== subject
    )
      continue;
    const closeTime: number = offset + contact.start;
    if (closeTime < maxFrame || closeTime <= maxState) return "grip";
  }
  for (const hold of motion.holds) {
    if (hold.prop !== subject) continue;
    const closeTime: number = offset + hold.start;
    if (closeTime < maxFrame || closeTime <= maxState) return "grip";
  }
  return "none";
}
