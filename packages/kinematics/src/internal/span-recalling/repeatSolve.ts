import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { rigWeights } from "../target-solving/rigWeights";
import type { IReplay } from "./IReplay";
import { firstChangedWish } from "./firstChangedWish";
import { sameInput } from "./sameInput";
import { samePrefix } from "./samePrefix";

/** Replay one completed solve only when its reads and its incoming pose history still agree. */
export function repeatSolve<Value>(
  timed: ITimed,
  saved: (IReplay.ISolve<Value> | null)[],
  previous: readonly (IReplay.ISolve<Value> | null)[] | undefined,
  pieces: readonly IAutoMovieResolvedPieces[],
  until: number,
  inputs: unknown,
  solve: (at: ITimed) => IAutoMovieStagingResult<Value>,
  renew: (value: Value) => Value,
): IAutoMovieStagingResult<Value> {
  const replay: IReplay = timed.replay!;
  const { poses } = replay;
  if (!poses) return solve(timed);
  if (replay.current !== timed) {
    replay.current = timed;
    const { staging, schedule, reads, begin, cut, rates, holders, opened, tracks, struck,
      touches, ways, rigs, rolling, demand, weights } = timed;
    // Only the built-in reader follows solely from the rigs. An explicit
    // cost table can change a single arm without changing its declaration.
    const derived = weights && "source" in weights && weights.source === rigWeights;
    replay.ground = {
      staging, schedule, reads, begin, cut, rates, holders, opened, tracks, ways, rolling,
      ...(weights && !derived && { weights }),
      ...(struck && { struck }), ...(touches && { touches }), ...(rigs && { rigs }), ...(demand && { demand }),
    };
  }
  const ground: IReplay.IGround = replay.ground!;
  const prior: IReplay.ISolve<Value> | null | undefined = previous?.[saved.length];
  if (prior && replay.before) {
    if (
      replay.comparison?.was !== prior.ground ||
      replay.comparison.now !== ground
    )
      replay.comparison = {
        was: prior.ground,
        now: ground,
        change: replay.before.componentsOnly ? -Infinity : firstChangedWish(prior.ground, ground),
        sameClock: sameInput(prior.ground.schedule.seconds, ground.schedule.seconds),
        prefixes: new Map(),
      };
    const through = Math.max(until, prior.through);
    if (!replay.before.componentsOnly && through < replay.comparison.change &&
      sameInput(prior.inputs, inputs) && samePrefix(prior.pieces, pieces, through, replay.comparison.prefixes) &&
      poses.restore(prior.changes)) {
      const value: Value = renew(prior.value);
      saved.push({ ...prior, ground, through, inputs, pieces, value });
      for (const fold of prior.folded) replay.now.folds.push(fold);
      return { success: true, value };
    }
  }
  const at: number = replay.now.folds.length;
  let told: boolean = false;
  // A constant pose can discard durations when narrowing its question.
  // Rebuild the partition and its history on a different clock.
  poses.begin(prior && replay.before && replay.comparison?.sameClock
    ? prior.changes
    : undefined);
  replay.through = until;
  const answer: IAutoMovieStagingResult<Value> = solve({
    ...timed,
    passes: {
      ...timed.passes,
      tell: (...args) => {
        told = true;
        timed.passes.tell(...args);
      },
    },
  });
  const changes: IReplay.ISolve<Value>["changes"] = poses.end();
  const through = replay.through;
  replay.through = undefined;
  saved.push(
    answer.success && !told && !answer.warnings?.length
      ? {
          ground,
          through,
          inputs,
          pieces,
          changes,
          value: answer.value,
          folded: replay.now.folds.slice(at),
        }
      : null,
  );
  return answer;
}
