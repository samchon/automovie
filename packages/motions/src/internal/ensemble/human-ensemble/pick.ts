import type { IAutoMovieMotionHumanEnsemble, IAutoMovieMotionHumanAttribute } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { IPickResult } from "./IPickResult";
import { stream as humanAttributeStream } from "../human-attribute/stream";
import type { IPickB } from "./IPickB";
import type { IPickE } from "./IPickE";

/**
 * Which members an authored outcome falls on: exactly `count` of those
 * `among` admits, chosen by the seed, and where an attribute is named the
 * members lower in it more often (weighted sampling without replacement with
 * weight `1 - value`, Efraimidis and Spirakis 2006: the largest keys `u^(1 /
 * w)`).
 * Parameter ensemble: The ensemble.
 * Parameter count: How many, the author's.
 * Parameter name: The outcome's name, which keys its draws.
 * Parameter among: Which members may take it; all when absent.
 * Parameter weighted: The attribute whose low values the outcome favours; uniform
 * when absent.
 * Returns: The chosen members' indices, ascending.
 * When fewer members are admitted than asked.
 */
export function pick(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  count: number,
  name: string,
  among?: (member: IAutoMovieMotionHumanEnsemble.IMember) => boolean,
  weighted?: IAutoMovieMotionHumanAttribute.Name,
): number[] {
  const admitted: IAutoMovieMotionHumanEnsemble.IMember[] =
    ensemble.members.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        among?.(m) ?? true,
    );
  if (count < 0 || count > admitted.length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${ensemble.input.id}.pick.${name}`,
      value: count,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: admitted.length,
        unit: "",
      },
      reason: `${count} members asked for ${name} and ${admitted.length} may take it`,
      fix: "ask no more members than may take the outcome",
    });
  return admitted
    .map((m: IAutoMovieMotionHumanEnsemble.IMember): IPickResult => {
      const u: number = Math.max(
        1e-12,
        humanAttributeStream(
          ensemble.input.seed,
          ensemble.input.id,
          m.index,
          `pick:${name}`,
        ).float(0),
      );
      const w: number =
        weighted === undefined
          ? 1
          : Math.max(1e-6, 1 - (m.attributes[weighted] ?? 0.5));
      return { index: m.index, key: Math.log(u) / w };
    })
    .sort(
      (a: IPickB, b: IPickB): number => b.key - a.key || a.index - b.index,
    )
    .slice(0, count)
    .map((e: IPickE): number => e.index)
    .sort((a: number, b: number): number => a - b);
}
