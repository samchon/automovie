import type {
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanSleep,
  IAutoMovieMotionHumanTurnOver,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmConnect } from "../../posture/internal/HumanArmConnect";
import { turnOver } from "../../internal/floor/turnOver";

/*
 * Sleep with seeded position changes: over a long lie, the lying performer
 * turns over `changes` times into positions drawn by how much of the night
 * people spend in each (Skarpsno et al. 2017), never the one it lies in, at
 * seeded instants spread over the sleep; between, it holds still. De Koninck et
 * al. 1992 count such shifts through the night; a film sleep compresses them
 * into its seconds.
 * Parameter chain: The lying performer's chain.
 * Parameter params: The sleep's length, changes, seed and support.
 * Returns: The chain with the turns appended.
 * When the changes are not a whole count of one or more,
 * or the sleep is too short to hold between them.
 */
export function sleep<Chain extends sleep.IChain<Chain>>(
  chain: Chain,
  params: IAutoMovieMotionHumanSleep.ISleep,
): Chain {
  if (params.changes < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "changes",
      value: params.changes,
      reason: "a sleep changes position a whole number of times, one or more",
      fix: "give a positive whole count",
    });
  // Each turn takes up to two quarter turns of a second each.
  const free: number = params.duration - 2 * params.changes;
  if (free <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: params.duration,
      feasible: {
        kind: "range",
        minimum: 2 * params.changes,
        maximum: null,
        unit: "s",
      },
      reason: `${params.changes} changes leave no stillness in ${params.duration} s`,
      fix: "sleep longer or change position fewer times",
    });
  // The seeded draws, in the order they are used: a weight for each stillness,
  // then a position for each change.
  const drawAt: (index: number) => number = HumanArmConnect.prepareGenerator(
    params.seed,
  );
  const draws: number[] = Array.from(
    { length: 2 * params.changes + 1 },
    (_: unknown, index: number): number => drawAt(index),
  );
  const weights: number[] = draws
    .slice(0, params.changes + 1)
    .map((u: number): number => 0.5 + u);
  const total: number = weights.reduce(
    (a: number, b: number): number => a + b,
    0,
  );
  const draw: ReturnType<typeof prepareDraw> = prepareDraw();
  let current: IAutoMovieMotionHumanTurnOver.Position | undefined;
  let out: Chain = chain;
  for (let i: number = 0; i < params.changes; ++i) {
    const to: IAutoMovieMotionHumanTurnOver.Position = draw(
      draws[params.changes + 1 + i]!,
      current,
    );
    current = to;
    const turn: IAutoMovieMotionHumanTurnOver = {
      to,
      hold: (free * weights[i + 1]!) / total,
      ...(params.on === undefined ? {} : { on: params.on }),
    };
    out = out.play({ name: "turnOver", template: turnOver, params: turn });
  }
  return out;
}

/*
 * What a sleep appends its turns to.
 */
export namespace sleep {
  /*
   * A chain the prepared turns are appended to.
   */
  export interface IChain<Chain> {
    /*
     * Append a turn.
     */
    play(playing: IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanTurnOver>): Chain;
  }
}

/*
 * The share of time in bed spent in each lying position, Skarpsno et al. 2017
 * (BMJ Open 7:e015618): side 54.1 %, back 37.5 %, front 7.3 %; the side split
 * evenly.
 */
const PREVALENCE: Readonly<
  Record<IAutoMovieMotionHumanTurnOver.Position, number>
> = {
  lateralLeft: 0.541 / 2,
  lateralRight: 0.541 / 2,
  supine: 0.375,
  prone: 0.073,
};

/*
 * The positions a sleeper lies in, as `PREVALENCE` weighs them.
 */
const POSITIONS: readonly IAutoMovieMotionHumanTurnOver.Position[] = [
  "lateralLeft",
  "lateralRight",
  "supine",
  "prone",
];

/*
 * A position drawn by prevalence, excluding the current one.
 */
function prepareDraw(): (
  u: number,
  current: IAutoMovieMotionHumanTurnOver.Position | undefined,
) => IAutoMovieMotionHumanTurnOver.Position {
  return (
    u: number,
    current: IAutoMovieMotionHumanTurnOver.Position | undefined,
  ): IAutoMovieMotionHumanTurnOver.Position => {
    const options: IAutoMovieMotionHumanTurnOver.Position[] = POSITIONS.filter(
      (p: IAutoMovieMotionHumanTurnOver.Position): boolean => p !== current,
    );
    const sum: number = options.reduce(
      (a: number, p: IAutoMovieMotionHumanTurnOver.Position): number =>
        a + PREVALENCE[p],
      0,
    );
    let left: number = u * sum;
    for (const p of options) {
      left -= PREVALENCE[p];
      if (left < 0) return p;
    }
    return options.at(-1)!;
  };
}
