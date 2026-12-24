import type {
  AutoMovieFacialControlChannel,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanExpressionKey,
  IAutoMovieMotionHumanPartExpression,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { facialRecipe } from "../facial-expression/facialRecipe";
import type { IBlinkStroke } from "./IBlinkStroke";

/**
 * The phases and keys of a train of closures of the lids.
 *
 * Each closure takes its `close`, `dwell` and `open` phases, with `gap` seconds
 * of open eyes between two. The face of a key is the given channels at its
 * share of weight, so a partial closure is the same face with less of it.
 *
 * @param stem A name that keeps this train's instants apart from others.
 * @param stroke The seconds of one closure.
 * @param channels The face of closed lids.
 * @param count The closures.
 * @param gap The seconds between two closures.
 * @param after The instant that follows the last closure.
 * @returns The phases to place in order, the expression part and the instant at
 *   which the first closure starts.
 * @todo Waits for a declaration repeated n times as data. Then one closure is stated
 *   with its gap and its count.
 */
export function blinkOperations(
  stem: string,
  stroke: IBlinkStroke,
  channels: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>,
  count: number,
  gap: number,
  after: string,
): {
  phases: IAutoMovieMotionHumanPhases.IPhase[];
  part: IAutoMovieMotionHumanPartExpression<string>;
} {
  const face: IAutoMovieExpressionRecipe = facialRecipe(stem, channels);
  const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
  const keys: IAutoMovieMotionHumanExpressionKey<string>[] = [];
  for (let index = 0; index < count; ++index) {
    const name = `${stem}${index + 1}`;
    const next: string =
      index + 1 === count
        ? after
        : gap > 0
          ? `${name}Gap`
          : `${stem}${index + 2}Close`;
    phases.push(
      { name: `${name}Close`, length: stroke.close },
      { name: `${name}Shut`, length: stroke.dwell },
      { name: `${name}Open`, length: stroke.open },
    );
    if (index + 1 < count && gap > 0)
      phases.push({ name: `${name}Gap`, length: gap });
    keys.push(
      { time: `${name}Close`, target: face, weight: 0 },
      { time: `${name}Shut`, target: face, weight: 1 },
      { time: `${name}Open`, target: face, weight: 1 },
      { time: next, target: face, weight: 0 },
    );
  }
  return {
    phases,
    part: {
      type: "expression",
      props: { face: { type: "keys", keys: dedupe(keys) }, priority: "micro" },
    },
  };
}

/** Two closures that meet share the instant at which the eyes are open. */
function dedupe(
  keys: readonly IAutoMovieMotionHumanExpressionKey<string>[],
): readonly IAutoMovieMotionHumanExpressionKey<string>[] {
  return keys.filter(
    (key, index) => index === 0 || key.time !== keys[index - 1]!.time,
  );
}
