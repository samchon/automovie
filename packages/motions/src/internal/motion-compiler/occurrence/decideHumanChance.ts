import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanChance,
  IAutoMovieRandom,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanChanceDecision } from "./IHumanChanceDecision";

/**
 * Decide once whether a chance falls in this occurrence.
 *
 * A rate is met when the performer's own draw lies below it. A group's members
 * are drawn without replacement by a shuffle that stops after the count, so
 * every member that states the same draw finds the same ones (Godot
 * 7c97c29779, `core/variant/array.cpp`, `Array::shuffle`, MIT, Copyright (c)
 * 2014-present Godot Engine contributors, over a seeded stream).
 *
 * @param context The occurrence.
 * @param chance The chance.
 * @param path The chance's address, for the findings.
 * @returns The decision, or a finding for a rate outside 0 to 1 and a count
 *   that is not a whole number from 0 to the group's size.
 */
export function decideHumanChance(
  context: IAutoMovieMotionHumanActionContext,
  chance: IAutoMovieMotionHumanChance,
  path: string,
): IAutoMovieResult<IHumanChanceDecision, IAutoMovieMotionError, null> {
  if (chance.type === "rate") {
    const { key, rate, source }: IAutoMovieMotionHumanChance.IRate = chance;
    if (!(rate >= 0 && rate <= 1))
      return refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.rate`,
        value: rate,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "probability" },
        reason: `the rate of "${key}" is no probability`,
        fix: "give a rate from 0 to 1",
      }, context.offset);
    return {
      success: true,
      value: {
        happens: context.random(`variation/${key}/chance`).float(0) < rate,
        uses: [{ key, value: rate, source }],
      },
    };
  }
  const { key, among, count, seed }: IAutoMovieMotionHumanChance.IDrawn = chance;
  if (!Number.isInteger(count) || count < 0 || count > among.length)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.count`,
      value: count,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: among.length,
        unit: "subjects",
      },
      reason: `"${key}" cannot fall on ${count} of a group of ${among.length}`,
      fix: "give a whole number from 0 to the group's size",
    }, context.offset);
  const random: IAutoMovieRandom = AutoMovieCoreRandom.createRandom(
    AutoMovieCoreRandom.deriveSeed(seed, "variation", key),
  );
  const pool: string[] = [...among];
  for (let i: number = pool.length - 1; i >= pool.length - count; --i) {
    const pick: number = Math.floor(random.float(i) * (i + 1));
    [pool[i], pool[pick]] = [pool[pick]!, pool[i]!];
  }
  return {
    success: true,
    value: {
      happens: pool.slice(pool.length - count).includes(context.subject),
      uses: [],
    },
  };
}
