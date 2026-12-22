import {
  AutoMovieGeometryCounterRandomOperations as CounterRandom,
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryUnitStepOperations as UnitStep,
} from "@automovie/geometry";
import type { IAutoMovieMotionHumanResponse as Response } from "@automovie/interface";

import { readHumanNormalQuantile } from "./readHumanNormalQuantile";

const REACTION_SIGMA: number = Math.sqrt(Math.log(1 + 0.207 * 0.207));

/** A keyed cue response. The stream and warning belong to the triggering event. */
export function responseDelay(
  latency: Response.Latency, seed: string | undefined, morale = 1, anticipation = 0,
  sense: "seen" | "heard" | "touch" = "heard",
): number {
  if (latency !== "reaction") {
    if (latency.spread < 0) return NaN;
    if (latency.spread === 0) return Math.max(0, latency.mean);
    if (seed === undefined) return NaN;
    const random = Random.createRandom(seed);
    const [z] = CounterRandom.drawNormal(random.float(0), random.float(1));
    return Math.max(0, latency.mean + latency.spread * z);
  }
  if (seed === undefined || morale < 0 || morale > 1 || anticipation < 0 || anticipation > 1)
    return NaN;
  // HUMAN_REACTION_BANDS, c86e551ac2^ seeded-variation, lines 12-50.
  // Woods et al. 2015 tables 1-2, Shelton and Kumar 2010 section 4,
  // and Forster et al. 2002 table 1 give the sensory means in seconds.
  const mean = sense === "seen" ? 0.213 : sense === "touch" ? 0.197 : 0.183;
  const draw: number = Random.createRandom(seed).float(0);
  const tail: number = 0.022750131948179195;
  const z: number = readHumanNormalQuantile(tail + draw * (1 - 2 * tail));
  const lead = 0.05 * UnitStep.smoothstep(anticipation);
  return Math.max(0.1, mean * Math.exp(REACTION_SIGMA * z - REACTION_SIGMA * REACTION_SIGMA / 2) * (1.3 + (1 - 1.3) * morale) - lead);
}
