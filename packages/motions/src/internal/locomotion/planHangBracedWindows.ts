import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { HangBracedLimb } from "./HangBracedLimb";
import type { IHangBracedHold } from "./IHangBracedHold";
import type { IHangBracedStance } from "./IHangBracedStance";
import { planHangBracedSame as same } from "./planHangBracedSame";

/**
 * Each limb's contact windows: from the instant its hold is reached until it
 * leaves it for the next.
 */
export function planHangBracedWindows(
  stances: readonly IHangBracedStance[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  function held(
    part: HangBracedLimb,
    holds: readonly IHangBracedHold[],
  ): IAutoMovieMotionHumanContactWindow[] {
    const out: IAutoMovieMotionHumanContactWindow[] = [];
    const first: IHangBracedHold = holds[0]!;
    let reached: number = first.floor && !first.step ? 0 : stances[0]!.time;
    for (let i: number = 0; i < stances.length; ++i) {
      const hold: IHangBracedHold = holds[i]!;
      const next: IHangBracedHold | undefined = holds[i + 1];
      if (next !== undefined && same(hold, next)) continue;
      const leaves: number = next === undefined ? duration : stances[i]!.time;
      out.push({
        part,
        kind: hold.kind === "grip" ? "grip" : "plant",
        support: hold.support,
        start: Math.min(1, reached / duration),
        end: Math.min(1, leaves / duration),
      });
      if (next !== undefined) reached = stances[i + 1]!.time;
    }
    return out;
  }
  return [
    ...held(
      "leftHand",
      stances.map((s: IHangBracedStance) => s.holds.leftHand),
    ),
    ...held(
      "rightHand",
      stances.map((s: IHangBracedStance) => s.holds.rightHand),
    ),
    ...held(
      "leftFoot",
      stances.map((s: IHangBracedStance) => s.holds.leftFoot),
    ),
    ...held(
      "rightFoot",
      stances.map((s: IHangBracedStance) => s.holds.rightFoot),
    ),
  ];
}
