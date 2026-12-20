import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { StrikingLimb } from "./StrikingLimb";
import type { StrikingVerdicts } from "./StrikingVerdicts";
import { need } from "./feature/need";

export namespace strikingScenarios {
  export const FAMILIES = [
    "striking-jab-cover",
    "striking-observed-cover",
    "striking-crosses",
    "striking-kicks",
    "striking-redirect",
    "striking-fooled",
    "striking-check",
    "striking-knee",
    "striking-air",
  ] as const;

  export type Family = (typeof FAMILIES)[number];

  export const JAB_RANGE = 1.1 / 0.86;
  export const CROSS_RANGE = 1.0 / 0.86;
  export const KICK_RANGE = 1.0;

  export interface IScenario {
    a: AutoMovieMotionHumanChainCore;
    b?: AutoMovieMotionHumanChainCore;
    gap: number;
    meets: Record<string, readonly StrikingVerdicts.Class[]>;
    refuses?: string;
    ghost?: AutoMovieMotionHumanChainCore;
    late?: AutoMovieMotionHumanChainCore;
    coverAfterContact?: { seed: string; strike: string };
  }

  export type IStage = Partial<Record<Family, (a: IAutoMovieBodyMeasure, b: IAutoMovieBodyMeasure) => IScenario>>;
}

/**
 * Build striking scenarios for two bodies from explicitly authored stage definitions.
 */
export function strikingScenarios(
  a: IAutoMovieBodyMeasure,
  b: IAutoMovieBodyMeasure,
  stage: strikingScenarios.IStage = {},
): Record<strikingScenarios.Family, () => strikingScenarios.IScenario> {
  const arm = (measure: IAutoMovieBodyMeasure) => StrikingLimb.length({ measure }, "leftHand", false);
  const leg = (measure: IAutoMovieBodyMeasure) => StrikingLimb.length({ measure }, "leftFoot", false);
  const entries = strikingScenarios.FAMILIES.map((family) => [
    family,
    (): strikingScenarios.IScenario => {
      const builder = need(
        stage[family],
        `${family} needs authored guard, strike and defence timing (arm ${arm(a).toFixed(2)} m, leg ${leg(a).toFixed(2)} m).`,
      );
      return builder(a, b);
    },
  ]);
  return Object.fromEntries(entries) as Record<strikingScenarios.Family, () => strikingScenarios.IScenario>;
}
