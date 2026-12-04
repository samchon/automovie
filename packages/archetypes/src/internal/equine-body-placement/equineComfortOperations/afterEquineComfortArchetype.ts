import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineComfortCue } from "../../../animals/AutoMovieArchetypeEquineComfortCue";
import { AutoMovieArchetypeEquineExpression } from "../../../animals/AutoMovieArchetypeEquineExpression";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../../animals/AutoMovieArchetypeEquineExpressionCue";
import { AutoMovieArchetypeEquineStance } from "../../../animals/AutoMovieArchetypeEquineStance";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";

/** Play acts over a horse's ride after it halts. */
export function afterEquineComfortArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  acts: readonly AutoMovieArchetypeEquineComfortCue.Act[],
): AutoMovieArchetypeEquineExpression.IRide<Id, D> {
  function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: animal.archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix: "Ask for comfort acts once the horse has halted, each over a positive window, one after another.",
    });
  }
  const rows: AutoMovieArchetypeEquineStanceCue.Cue[] = [];
  const cues: AutoMovieArchetypeEquineExpressionCue.Cue[] = [];
  let last: number = -Infinity;
  for (const act of [...acts].sort(
    (
      p: AutoMovieArchetypeEquineComfortCue.Act,
      q: AutoMovieArchetypeEquineComfortCue.Act,
    ): number => p.from - q.from,
  )) {
    if (act.seconds <= 0)
      refuse("seconds", act.seconds, `a ${act.kind} needs a positive window`);
    if (act.from < last)
      refuse("from", act.from, `the ${act.kind} overlaps the act before it`);
    if (act.from < ride.duration && ride.plan.at(act.from).speed > 0)
      refuse(
        "from",
        act.from,
        `the ${act.kind} is asked for while the horse is moving`,
      );
    if (act.kind === "paw" && act.strokes <= 0)
      refuse(
        "strokes",
        act.strokes,
        "pawing takes a positive whole number of strokes",
      );
    expand(act, rows, cues);
    last = act.from + act.seconds;
  }
  return AutoMovieArchetypeEquineExpression.layer(
    animal,
    AutoMovieArchetypeEquineStance.after(animal, ride, rows),
    cues,
  );
}

/*
   * Expand one act into stance rows and expression cues.
   */
function expand(
  act: AutoMovieArchetypeEquineComfortCue.Act,
  rows: AutoMovieArchetypeEquineStanceCue.Cue[],
  cues: AutoMovieArchetypeEquineExpressionCue.Cue[],
): void {
  const s: number = act.seconds;
  function phases(
    entry: number,
    hold: number,
    exit: number,
    delay: number = 0,
  ): AutoMovieArchetypeEquineStanceCue.IPhases {
    return {
      from: act.from + delay * s,
      entry: entry * s,
      hold: hold * s,
      exit: exit * s,
    };
  }
  function window(
    ease: number,
    from: number = 0,
    to: number = 1,
  ): AutoMovieArchetypeEquineExpressionCue.IWindow {
    return {
      from: act.from + from * s,
      to: act.from + to * s,
      ease: Math.min(ease, ((to - from) * s) / 4),
    };
  }
  if (act.kind === "rest")
    rows.push({ kind: "rest", side: act.side, ...phases(0.15, 0.7, 0.15) });
  else if (act.kind === "paw")
    rows.push({
      kind: "paw",
      side: act.side,
      strokes: act.strokes,
      ...phases(0.2, 0.6, 0.2),
    });
  else if (act.kind === "stamp")
    rows.push({ kind: "stamp", limb: act.limb, ...phases(0.55, 0.15, 0.3) });
  else if (act.kind === "cowKick")
    rows.push({ kind: "cowKick", side: act.side, ...phases(0.4, 0.2, 0.4) });
  else if (act.kind === "shake") {
    cues.push({ kind: "shake", ...window(0.15 * s, 0, 0.6) });
    rows.push({ kind: "shake", ...phases(0.05, 0.65, 0.1, 0.2) });
  } else if (act.kind === "doze") {
    cues.push({ kind: "carriage", carriage: "doze", ...window(1.5) });
    cues.push({ kind: "ear", side: "left", carriage: "droop", ...window(1) });
    cues.push({
      kind: "ear",
      side: "right",
      carriage: "droop",
      ...window(1),
    });
    cues.push({ kind: "lip", action: "slack", ...window(1) });
  } else if (act.kind === "flehmen") {
    cues.push({ kind: "carriage", carriage: "flehmen", ...window(0.6) });
    cues.push({ kind: "lip", action: "curl", ...window(0.5, 0.1, 0.9) });
  } else if (act.kind === "yawn") {
    cues.push({ kind: "carriage", carriage: "yawn", ...window(0.5) });
    cues.push({ kind: "jaw", action: "yawn", ...window(0.5, 0.1, 0.9) });
  } else if (act.kind === "swish")
    cues.push({ kind: "tail", carriage: "swish", ...window(0.3) });
  else if (act.kind === "twitch")
    cues.push({ kind: "twitch", region: act.region, at: act.from });
  else if (act.kind === "urinate") {
    rows.push({ kind: "camp", ...phases(0.25, 0.5, 0.25) });
    cues.push({
      kind: "tail",
      carriage: "raised",
      ...window(0.1 * s, 0.2, 0.8),
    });
  } else cues.push({ kind: "tail", carriage: "raised", ...window(0.5) });
}
