import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../../animals/AutoMovieArchetypeEquineExpressionCue";

import type { Held } from "./Held";
import type { Channel } from "./Channel";

/**
 * Admit the cues: ordered windows, one cue at a time per channel, and
 * clearances that agree with their acts.
 * Parameter archetype: The animal's producer name, for a refusal.
 * Parameter cues: The cues.
 * Returns: The held cues.
 * For a malformed window, overlapping
 * cues on a channel or a clearance its act contradicts.
 */
export function admit(
  archetype: string,
  cues: readonly AutoMovieArchetypeEquineExpressionCue.Cue[],
): readonly Held[] {
  function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix: "Give each cue a window longer than twice its ease, one cue at a time per channel, and a clearance its act allows.",
    });
  }
  const held: Held[] = [];
  for (const cue of cues) {
    if (cue.kind === "vocalize" || cue.kind === "twitch") {
      continue;
    }
    if (cue.ease <= 0 || 2 * cue.ease > cue.to - cue.from)
      refuse("ease", cue.ease, `a ${cue.kind} cue needs from + 2 ease <= to`);
    if (cue.kind === "reach") {
      // Acts whose muzzle touches its target.
      const touching: boolean =
        cue.act === "greet" ||
        cue.act === "graze" ||
        cue.act === "hay" ||
        cue.act === "drink" ||
        cue.act === "rub" ||
        cue.act === "groom" ||
        cue.act === "bite" ||
        cue.act === "suckle";
      if (touching ? cue.gap !== 0 : cue.gap <= 0)
        refuse(
          "gap",
          cue.gap,
          touching
            ? `a ${cue.act} touches its target, so its clearance is zero`
            : "a sniff keeps a positive clearance",
        );
    }
    held.push(cue);
  }
  function channel(cue: Held): Channel {
    return cue.kind === "attend" ||
      cue.kind === "reach" ||
      cue.kind === "carriage"
      ? "head"
      : cue.kind === "ear"
        ? `${cue.side}Ear`
        : cue.kind;
  }
  const ordered: Held[] = [...held].sort(
    (p: Held, q: Held): number => p.from - q.from,
  );
  ordered.forEach((cue: Held, index: number): void => {
    // The latest earlier cue on the same channel.
    let before: Held | undefined;
    for (let k: number = index - 1; k >= 0 && before === undefined; --k)
      if (channel(ordered[k]!) === channel(cue)) before = ordered[k];
    if (before !== undefined && cue.from < before.to)
      refuse(
        "cues",
        channel(cue),
        `two cues overlap on the ${channel(cue)} channel at ${cue.from} s`,
      );
  });
  return held;
}
