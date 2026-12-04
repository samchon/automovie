import { AutoMovieEngineMath } from "@automovie/engine";
import type { AutoMovieArchetypeEquineComfortCue } from "../../../animals/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../../animals/AutoMovieArchetypeEquineExpressionCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

/** A seeded idle cycle of comfort acts. */
export function idleEquineComfortArchetype(
  seed: number,
  from: number,
  to: number,
): AutoMovieArchetypeEquineComfortCue.Act[] {
  const acts: AutoMovieArchetypeEquineComfortCue.Act[] = [];
  function draw(slot: number, domain: number): number {
    return AutoMovieEngineMath.seededValue(seed, slot, domain);
  }
  function within(bounds: Bounds, value: number): number {
    return bounds[0] + (bounds[1] - bounds[0]) * value;
  }
  let side: AutoMovieArchetypeEquineExpressionCue.Side =
    draw(0, 0) < 0.5 ? "left" : "right";
  let at: number = from;
  for (let slot: number = 1; ; slot++) {
    const start: number = at + within(GAP, draw(slot, 1));
    const kind: IdleKind = KINDS[Math.floor(draw(slot, 2) * KINDS.length)]!;
    const seconds: number = within(IDLE[kind], draw(slot, 3));
    if (start + seconds > to) return acts;
    const pick: number = draw(slot, 4);
    const window: AutoMovieArchetypeEquineComfortCue.IWindow = {
      from: start,
      seconds,
    };
    if (kind === "rest") {
      acts.push({ kind, side, ...window });
      side = side === "left" ? "right" : "left";
    } else if (kind === "paw")
      acts.push({
        kind,
        side: pick < 0.5 ? "left" : "right",
        strokes: 2 + Math.floor(pick * 3),
        ...window,
      });
    else if (kind === "stamp")
      acts.push({
        kind,
        limb: LIMBS[Math.floor(pick * LIMBS.length)]!,
        ...window,
      });
    else if (kind === "cowKick")
      acts.push({ kind, side: pick < 0.5 ? "left" : "right", ...window });
    else if (kind === "twitch")
      acts.push({
        kind,
        region: REGIONS[Math.floor(pick * REGIONS.length)]!,
        ...window,
      });
    else acts.push({ kind, ...window });
    at = start + seconds;
  }
}

/*
 * Each idle act's length bounds, seconds: authored.
 */
const IDLE: Readonly<Record<IdleKind, Bounds>> = {
  rest: [8, 14],
  doze: [6, 10],
  swish: [1.5, 3],
  twitch: [0.5, 1],
  paw: [2, 3.5],
  stamp: [0.6, 0.9],
  shake: [1.5, 2.5],
  cowKick: [0.8, 1.2],
  yawn: [2.5, 4],
  flehmen: [3, 5],
};

/*
 * The idle kinds in a fixed order, so a seed picks the same one every time.
 */
const KINDS: readonly IdleKind[] = [
  "rest",
  "doze",
  "swish",
  "twitch",
  "paw",
  "stamp",
  "shake",
  "cowKick",
  "yawn",
  "flehmen",
];

/*
 * The neutral gap between idle acts, seconds: authored.
 */
const GAP: Bounds = [1, 3];

/*
 * The twitch regions in a fixed order.
 */
const REGIONS: readonly AutoMovieArchetypeEquineExpressionCue.Region[] = [
  "neck",
  "shoulder",
  "barrel",
  "flank",
  "croup",
];

/*
 * The limbs in a fixed order.
 */
const LIMBS: readonly AutoMovieArchetypeQuadrupedBody.Limb[] = [
  "leftFore",
  "rightFore",
  "leftHind",
  "rightHind",
];

/*
 * An idle act's kind.
 */
type IdleKind = Exclude<
  AutoMovieArchetypeEquineComfortCue.Act["kind"],
  AutoMovieArchetypeEquineComfortCue.Elimination
>;

/*
 * Seconds bounds of an idle act or gap.
 */
type Bounds = readonly [number, number];
