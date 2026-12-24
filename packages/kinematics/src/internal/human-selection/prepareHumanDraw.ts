import type {
  IAutoMovieMotionHumanChance as Chance,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanSelection } from "./IHumanSelection";

export function prepareHumanDraw(digest: Context["digest"]) {
  // One schedule owns the shared draws. Only the trial stream reads the
  // occurrence, so placing another soldier first cannot change the volley.
  const groups: Map<string, Set<string>> = new Map();

  function sample(key: readonly unknown[]): number {
    // Thirteen hexadecimal digits give 52 exact bits, strictly below one.
    const prefix: number = "sha256:".length;
    return Number.parseInt(digest(key).slice(prefix, prefix + 13), 16) *
      Number.EPSILON;
  }

  return function draw(
    chance: Context.IData<Chance>,
    state: Pick<IHumanSelection, "performer" | "action" | "occurrence" | "performers">,
  ): IAutoMovieResult<boolean, Registry.IRelative<string>, null> {
    const { performer } = state;
    const { key } = chance;
    if (chance.type === "rate") {
      const { rate, source } = chance;
      if (rate < 0 || rate > 1)
        return motionFailure("motion.chance", "range", rate, "a probability from zero through one",
          "The rate is outside the probability interval.", ["rate"]);
      if (source.type === "provisional" ||
          !(source.type === "cited" ? source.citation : source.formula).trim())
        return motionFailure("motion.chance", "parameter", source.type, "a cited or derived probability",
          "The rate lacks a measured or derived basis.", ["source"]);
      if (rate === 0 || rate === 1) return { success: true, value: rate === 1 };
      const seed: string | number | undefined = state.performers.find(
        (p) => p.id === performer,
      )?.seed;
      if (seed === undefined)
        return motionFailure("motion.chance", "reference", performer, "a performer seed",
          "No trial stream is declared for this performer.");
      return {
        success: true,
        value: sample(["rate", seed, performer, state.action, state.occurrence, key]) < rate,
      };
    }
    const { among, count, seed } = chance;
    if (!Number.isInteger(count) || count < 0 || count > among.length)
      return motionFailure("motion.chance", "range", count, "a whole count within the group",
        "The requested number cannot be drawn without replacement.", ["count"]);
    const seedTag: string = `${typeof seed === "number" ? "n" : "s"}${String(seed)}`;
    const group: string = `${seedTag.length}:${seedTag}|${key.length}:${key}|${count}|${among.map((id) => `${id.length}:${id}`).join(",")}`;
    let selected: Set<string> | undefined = groups.get(group);
    if (!selected) {
      const subjects: Set<string> = new Set(among);
      if (subjects.size !== among.length)
        return motionFailure("motion.chance", "conflict", key, "distinct group subjects",
          "A subject occurs more than once in the draw.", ["among"]);
      const pool: string[] = count === 0 || count === among.length
        ? []
        : [...among];
      selected = count === among.length ? subjects : new Set();
      // Partial Fisher-Yates. Stop once the selected suffix is complete.
      // curv 710fc10895, extern/googletest/googletest/src/gtest-internal-inl.h:307-329
      // and test/gtest_unittest.cc:933-960,973-989.
      while (selected.size < count) {
        const index: number = Math.floor(
          sample(["drawn", seed, key, pool.length]) * pool.length,
        );
        selected.add(pool[index]!);
        pool[index] = pool[pool.length - 1]!;
        pool.pop();
      }
      groups.set(group, selected);
    }
    return { success: true, value: selected.has(performer) };
  };
}
