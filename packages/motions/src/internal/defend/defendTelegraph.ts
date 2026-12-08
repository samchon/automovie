import type { IAutoMovieMotionHumanPlacedAction } from "@automovie/interface";

/**
 * How much of a strike its preparation shows, in [0, 1] (provisional, missing:
 * a study measuring how visible each technique's preparation is): a round
 * kick's chamber shows most (1.0), a push kick or a knee 0.8, a rear-hand
 * punch's turn 0.6 and a lead jab 0.4; any other strike 0.8.
 */
export function defendTelegraph(
  attack: Pick<IAutoMovieMotionHumanPlacedAction, "family" | "params">,
): number {
  const params = attack.params as { technique?: string; hand?: string };
  if (attack.family === "kick") return params.technique === "round" ? 1 : 0.8;
  if (attack.family === "punch")
    return params.technique === "straight" && (params.hand ?? "lead") === "lead"
      ? 0.4
      : 0.6;
  return 0.8;
}
