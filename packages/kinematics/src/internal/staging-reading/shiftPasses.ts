import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieRigidTransform, IAutoMovieStagingCycle } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkRotation } from "./checkRotation";
import { entryFrameNames } from "./entryFrameNames";
import { powerTransform } from "./powerTransform";
import { readFrame } from "./readFrame";
import { resolveFrame } from "./resolveFrame";

/**
 * Move the frames of a statement by the steps of the cycles around it. Only what is fixed
 * to the same link as the frame of the step moves, or to the world with one of the world.
 */
export function shiftPasses(reading: IReading, { scope }: IReadingEntry, frames: readonly IAutoMovieResolvedFrame[]): readonly IAutoMovieResolvedFrame[] {
  let moved: readonly IAutoMovieResolvedFrame[] = frames;
  for (let at: IReadingScope | null = scope; at !== null; at = at.parent) {
    if (at.cycle === null) continue;
    const { entry } = at.cycle;
    const { shift } = entry.node as IAutoMovieStagingCycle;
    if (shift === undefined) continue;
    const segments: ReadingPath = [...entry.segments, "shift"];
    const held: IAutoMovieResolvedFrame | null = resolveFrame(
      entryFrameNames(reading, entry), reading.report, [...segments, "in"], readFrame(reading, entry, [...segments, "in"], shift.in));
    if (checkRotation(reading.report, [...segments, "by", "rotation"], shift.by.rotation) === false || held === null) continue;
    if (held.type !== "fixed") {
      addFinding(reading.report, {
        kind: "uncalculated", segments: [...segments, "in"], expected: "A frame of the world or of a link",
        reason: "The frame of the step is not rigid in one link, and no step along such a frame is calculated yet.", fix: "Name a link, a site on a link or the world.",
        remedy: { at: segments },
      });
      continue;
    }
    if (at.pass === 0) continue;
    const { body, link, transform } = held;
    const step: IAutoMovieRigidTransform = Rigid.prepareCompose(Rigid.prepareCompose(transform)(powerTransform(shift.by, at.pass)))(Rigid.inverse(transform));
    const move = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
      if (frame.type === "derived") return { ...frame, of: frame.of.map(move) };
      return frame.type === "fixed" && frame.body === body && frame.link === link ? { ...frame, transform: Rigid.prepareCompose(step)(frame.transform) } : frame;
    };
    moved = moved.map(move);
  }
  return moved;
}
