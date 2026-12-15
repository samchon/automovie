import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/equine/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";

/**
 * Expand one comfort act into stance rows and expression cues.
 */
export function expandEquineComfortArchetype(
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
