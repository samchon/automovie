import { AutoMovieCoreMath } from "@automovie/core";

import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/equine/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { EQUINE_COMFORT_IDLE_GAP } from "./EQUINE_COMFORT_IDLE_GAP";
import { EQUINE_COMFORT_IDLE_KINDS } from "./EQUINE_COMFORT_IDLE_KINDS";
import { EQUINE_COMFORT_IDLE_REGIONS } from "./EQUINE_COMFORT_IDLE_REGIONS";
import { EQUINE_COMFORT_IDLE_SECONDS } from "./EQUINE_COMFORT_IDLE_SECONDS";
import type { EquineComfortIdleKind } from "./EquineComfortIdleKind";
import { withinEquineComfortIdle } from "./withinEquineComfortIdle";

/**
 * A seeded idle cycle of comfort acts: neutral gaps and acts alternate from
 * `from` until the next act would end after `to`, and each rest shifts the
 * weight to the other hind.
 * @param seed The seed every draw derives from.
 * @param from The cycle's start, seconds.
 * @param to The latest end of any act, seconds.
 * @returns The acts, in time order.
 */
export function idleEquineComfortArchetype(
  seed: number,
  from: number,
  to: number,
): AutoMovieArchetypeEquineComfortCue.Act[] {
  const acts: AutoMovieArchetypeEquineComfortCue.Act[] = [];
  const draw = (slot: number, domain: number): number =>
    AutoMovieCoreMath.seededValue(seed, slot, domain);
  let side: AutoMovieArchetypeEquineExpressionCue.Side =
    draw(0, 0) < 0.5 ? "left" : "right";
  let at: number = from;
  for (let slot: number = 1; ; slot++) {
    const start: number =
      at + withinEquineComfortIdle(EQUINE_COMFORT_IDLE_GAP, draw(slot, 1));
    const kind: EquineComfortIdleKind =
      EQUINE_COMFORT_IDLE_KINDS[
        Math.floor(draw(slot, 2) * EQUINE_COMFORT_IDLE_KINDS.length)
      ]!;
    const seconds: number = withinEquineComfortIdle(
      EQUINE_COMFORT_IDLE_SECONDS[kind],
      draw(slot, 3),
    );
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
        limb: AutoMovieArchetypeQuadrupedBody.LIMBS[
          Math.floor(pick * AutoMovieArchetypeQuadrupedBody.LIMBS.length)
        ]!,
        ...window,
      });
    else if (kind === "cowKick")
      acts.push({ kind, side: pick < 0.5 ? "left" : "right", ...window });
    else if (kind === "twitch")
      acts.push({
        kind,
        region:
          EQUINE_COMFORT_IDLE_REGIONS[
            Math.floor(pick * EQUINE_COMFORT_IDLE_REGIONS.length)
          ]!,
        ...window,
      });
    else acts.push({ kind, ...window });
    at = start + seconds;
  }
}
