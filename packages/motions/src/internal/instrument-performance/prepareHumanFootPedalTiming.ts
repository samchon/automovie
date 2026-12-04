import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Resolve each ramp and transfer boundary on the action clock before reading the prop. */
export function prepareHumanFootPedalTiming(
  presses: readonly IAutoMovieMotionHumanFoot.IPedalPress[],
  end: number,
  staging: IAutoMovieMotionHumanFoot.IPedalStaging | undefined,
): IPedalTiming {
  if (presses.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "presses",
      value: 0,
      reason: "the pedal drive has no strokes",
      fix: "give at least one press",
    });

  let heldUntil: number = 0;
  const shares: number[] = presses.map((press, index): number => {
    const share: number = press.share ?? 1;
    if (!(heldUntil < press.start && press.start <= press.end && press.end < end &&
          share >= 0 && share <= 1))
      throw badPress(index, [press.start, press.end, share]);
    heldUntil = press.end;
    return share;
  });

  // A gap has one shared default boundary. An authored key on either side
  // takes its place when only one side specifies a time.
  const boundaries: number[] = presses.slice(1).map((next, index): number => {
    const previous: IAutoMovieMotionHumanFoot.IPedalPress = presses[index]!;
    return previous.released ?? next.attack ?? previous.end + (next.start - previous.end) / 2;
  });
  const events: IAutoMovieMotionEvent[] = [];
  let previous: number = 0;
  const strokes: IPedalStroke[] = presses.map((press, index): IPedalStroke => {
    const start: number = press.attack ?? boundaries[index - 1] ?? 0;
    const release: number = press.released ?? boundaries[index] ?? end;
    if (!(previous <= start && start < press.start && press.end < release && release <= end))
      throw badPress(index, [start, press.start, press.end, release]);
    previous = release;
    if (press.attack !== undefined) events.push({ name: `attack${index + 1}`, time: start });
    events.push(
      { name: `down${index + 1}`, time: press.start },
      { name: `up${index + 1}`, time: press.end },
    );
    if (press.released !== undefined) events.push({ name: `released${index + 1}`, time: release });
    return { start, peak: press.start, release: press.end, end: release, share: shares[index]! };
  });
  const contactStart: number = staging === undefined ? 0 : strokes[0]!.start;
  const contactEnd: number = staging === undefined ? end : strokes.at(-1)!.end;
  if (staging !== undefined) {
    if (!(staging.start >= 0 && staging.start < contactStart &&
          contactEnd < staging.end && staging.end <= end && staging.clearance > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "staging",
        value: [staging.start, contactStart, contactEnd, staging.end, staging.clearance],
        reason: "the pedal needs time and clearance to leave and return to the entry plant",
        fix: "give an explicit first attack and last released key strictly inside the transfer boundaries, with positive clearance",
      });
    events.unshift({ name: "pedalApproach", time: staging.start });
    events.push({ name: "pedalReturn", time: staging.end });
  }
  return { strokes, contactStart, contactEnd, events };
}

/** Diagnose the first hold or ramp with an unusable window. */
function badPress(index: number, value: number[]): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `presses[${index}]`,
    value,
    reason: "pedal holds must leave room to press and release within the action",
    fix: "order disjoint attack and release ramps and choose a share from zero to one",
  });
}

/** The held plate window and exact drive keys, in action seconds. */
interface IPedalTiming {
  strokes: readonly IPedalStroke[];
  contactStart: number;
  contactEnd: number;
  events: readonly IAutoMovieMotionEvent[];
}

/** A ramp down, held travel and ramp up. */
interface IPedalStroke {
  start: number;
  peak: number;
  release: number;
  end: number;
  share: number;
}
