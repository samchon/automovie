import { AutoMovieCoreMath } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePosedHumanFrame } from "../../frame-composition/preparePosedHumanFrame";
import { humanMotionDrives } from "../../held-stroke/humanMotionDrives";
import { composeHumanSegment } from "../../part-composition/composeHumanSegment";
import { CARRIED } from "./CARRIED";
import type { IOverlayHold } from "./IOverlayHold";
import { captured } from "./captured";
import { framed } from "./framed";

/**
 * Capture each overlay on the carrier that shows its ending. Both hands take
 * the same outgoing pose. Publish earlier endpoints before reading later ones,
 * which may already show the earlier holds on their free hands.
 */
export function overlays(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): boolean {
  if (person.overlays.length === 0) return false;
  const next: number = person.segments[segment.index +
    1]?.entryTime ??
    Infinity;
  const sources: ReadonlySet<IAutoMovieMotionHumanSegment> = new Set(
    person.overlays,
  );
  const endings: Map<number, IOverlayHold[]> = new Map();
  for (const [index, held] of person.holds.entries()) {
    const { source } = held;
    if (
      source === undefined ||
      source.end <= Math.max(segment.entryTime, source.entryTime) ||
      source.end > next ||
      source.end === Infinity ||
      !sources.has(source)
    )
      continue;
    const hand: IOverlayHold = { index, source };
    const ending: IOverlayHold[] | undefined = endings.get(source.end);
    if (ending === undefined) endings.set(source.end, [hand]);
    else ending.push(hand);
  }
  if (endings.size === 0) return false;
  const { body } = person.performer;
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  const free: Readonly<Record<AutoMovieHumanSide, boolean>> = {
    left: !humanMotionDrives(segment.motion, "left"),
    right: !humanMotionDrives(segment.motion, "right"),
  };
  let changed: boolean = false;
  for (const [time, hands] of [...endings].sort(([a], [b]): number => a - b)) {
    // Take the displayed left limit, including any fading channels on the
    // carrier. The exact entry read would also retain outgoing free joints.
    const before: number = Math.max(
      segment.entryTime,
      AutoMovieCoreMath.adjacentFloat64(time, false),
    );
    const pose: IAutoMoviePose = posed(segment.composed.read(before).posture);
    let rides: boolean = false;
    for (const { index, source } of hands) {
      const held: IAutoMovieMotionHumanSegment.IHeld = person.holds[index]!;
      const frame: AutoMovieHumanoidBone =
        framed(source, held.side, Math.max(source.entryTime, before)) ??
          CARRIED;
      person.holds[index] = {
        ...held,
        carry: captured(body, held.side, frame, pose),
      };
      rides ||= free[held.side];
    }
    if (time < next && rides) {
      segment.composed = composeHumanSegment(person, segment);
      changed = true;
    }
  }
  return changed;
}
