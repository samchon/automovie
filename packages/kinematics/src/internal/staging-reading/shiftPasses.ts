import {
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingCycle,
} from "@automovie/interface";

import { sameContent } from "../frame-reading/sameContent";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { addShift } from "./addShift";
import { entryFrameNames } from "./entryFrameNames";
import { powerTransform } from "./powerTransform";
import { readFrame } from "./readFrame";
import { readShift } from "./readShift";
import { replaceOffset } from "./replaceOffset";
import { resolveFrame } from "./resolveFrame";
import { splitFrame } from "./splitFrame";

/**
 * Move the frames of a statement by the steps of the cycles around it. What moves is stated in the
 * same axes as the frame of the step: in the same link, in the world, on the same loose part, or in
 * the same frame that a rule makes, such as a place that a body has left or the middle of two.
 */
export function shiftPasses(
  reading: IReading,
  { scope }: IReadingEntry,
  frames: readonly IAutoMovieResolvedFrame[],
): readonly IAutoMovieResolvedFrame[] {
  let moved: readonly IAutoMovieResolvedFrame[] = frames;
  for (let at: IReadingScope | null = scope; at !== null; at = at.parent) {
    if (at.cycle === null) continue;
    const { entry } = at.cycle;
    const { shift } = entry.node as IAutoMovieStagingCycle;
    if (shift === undefined) continue;
    const segments: Reading.ReadingPath = [...entry.segments, "shift"];
    const held: IAutoMovieResolvedFrame | null = resolveFrame(
      entryFrameNames(reading, entry),
      reading.report,
      [...segments, "in"],
      readFrame(reading, entry, [...segments, "in"], shift.in),
    );
    if (
      Reading.checkRotation(reading.report, [...segments, "by", "rotation"], shift.by.rotation) === false ||
      held === null ||
      at.pass === 0
    )
      continue;
    const by: IAutoMovieRigidTransform = shift.shift === undefined
      ? shift.by
      : {
          ...shift.by,
          position: addShift(
            shift.by.position,
            readShift(reading, entry, [...segments, "shift"], shift.shift),
          ),
        };
    if (moved.length === 0) continue;
    const { root, offset } = splitFrame(held);
    const pass: number = at.pass;
    let apply: ReturnType<typeof Rigid.prepareCompose> | undefined;
    const move = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
      const own: splitFrame.ISplit = splitFrame(frame);
      if (sameAxes(own.root, root)) {
        if (apply === undefined) {
          const step: IAutoMovieRigidTransform = Rigid.prepareCompose(offset)(powerTransform(by, pass));
          apply = Rigid.prepareCompose(Rigid.prepareCompose(step)(Rigid.inverse(offset)));
        }
        return replaceOffset(frame, apply(own.offset));
      }
      return frame.type === "derived"
        ? { ...frame, of: frame.of.map(move) }
        : frame;
    };
    moved = moved.map(move);
  }
  return moved;
}

/** A held frame reads a resolved moment. Different scopes can spell that moment differently. */
function sameAxes(a: IAutoMovieResolvedFrame, b: IAutoMovieResolvedFrame): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "derived" && b.type === "derived" && a.rule.type === "held" && b.rule.type === "held")
    return a.moment === b.moment && sameContent(a.of, b.of);
  return sameContent(a, b);
}
