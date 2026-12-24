import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieProficiency,
  IAutoMovieMotionHumanQuantity as Quantity,
  IAutoMovieMotionHumanPhasesRanged as Ranged,
  IAutoMovieMotionHumanVariation as Variation,
} from "@automovie/interface";

import { drawMiss } from "../projectile-flight/drawMiss";
import { ANTICIPATION_RANGES } from "./ANTICIPATION_RANGES";
import type { IHumanSelection } from "./IHumanSelection";
import { drawWithinTwo } from "./drawWithinTwo";
import { responseDelay } from "./responseDelay";
import { settleRange } from "./settleRange";

/**
 * Prepare the numbers that skill, style and chance settle for one occurrence.
 *
 * Each draw depends on the performer's seed, the occurrence, the key and the
 * repeat alone, so every declaration of one key reads one number. A character's
 * share of a scatter keeps its draw through every occurrence.
 *
 * @param proficiency The skill that a range is read at.
 */
export function prepareQuantities(
  { performer, action, occurrence, performers }: Pick<IHumanSelection, "performer" | "action" | "occurrence" | "performers">,
  proficiency: Context.IData<IAutoMovieProficiency> | undefined,
): prepareQuantities.IPrepared {
  const actor = performers.find(({ id }) => id === performer);
  /** The performer's seed, read only where a number is drawn. */
  function seeded(): string | undefined {
    const seed: string | number | undefined = actor?.seed;
    return seed === undefined ? undefined : String(seed);
  }
  const uses = new Map<string, Variation.IUse>();
  function stream(chain: string, ...ids: string[]): string {
    return Random.deriveSeed(
      chain,
      performer,
      action,
      occurrence.root,
      ...occurrence.path,
      `[${occurrence.iterations.join(",")}]`,
      ...ids,
    );
  }
  /** One number in [0, 1) for a key. */
  function even(chain: string, kind: string, key: string): number {
    return Random.createRandom(stream(chain, kind, key)).float(0);
  }
  /** The range at the skill, scattered in proportion and never past zero. */
  function ranged(
    quantity: Pick<Context.IData<Ranged>, "range" | "skill" | "share" | "repeat">,
    trial?: string,
  ): number | undefined {
    const { range, skill, repeat = 0 } = quantity;
    const mean: number | undefined = settleRange(quantity, proficiency);
    if (mean === undefined || !range.scatter) return mean;
    const seed: string | undefined = seeded();
    if (seed === undefined) return mean;
    const [novice, elite] = range.scatter;
    const variation: number = settleRange(
      { range: { ...range, novice, elite }, skill },
      proficiency,
    )!;
    const own: number = range.style ?? 0.5;
    const style: string | undefined = actor!.profile?.style?.seed;
    const habit: number = drawWithinTwo(
      style === undefined
        ? Random.deriveSeed(seed, performer, "habit", range.key)
        : Random.deriveSeed(style, "habit", range.key),
    );
    const once: number = drawWithinTwo(
      stream(seed, "range", trial ?? range.key, String(repeat)),
    );
    const sigma: number = Math.sqrt(Math.log1p(variation * variation));
    return mean *
      Math.exp(sigma * (Math.sqrt(own) * habit + Math.sqrt(1 - own) * once) - sigma * sigma / 2);
  }
  function chosen(
    { key, options }: Context.IData<Variation.IChoice>,
    chain: string,
  ): number {
    let left: number = even(chain, "choice", key) *
      options.reduce((
      sum,
      { weight },
    ) => sum + weight, 0);
    return options.find(({ weight }) => (left -= weight) < 0)?.value ??
      options.at(-1)!.value;
  }
  function read(quantity: Context.IData<Quantity>): Variation.IUse | undefined {
    function used(
      value: number | undefined,
      { key, source }: Pick<Context.IData<Variation.IRange>, "key" | "source">,
    ): Variation.IUse | undefined {
      return value === undefined
        ? undefined
        : { key, value, source: source as Variation.IUse["source"] };
    }
    switch (quantity.type) {
      case "range":
        return used(ranged(quantity), quantity.range);
      case "between": {
        const seed: string | undefined = seeded();
        return seed === undefined
          ? undefined
          : used(
              quantity.minimum + (quantity.maximum - quantity.minimum) * even(seed, "between", quantity.key),
              quantity,
            );
      }
      case "choice": {
        const seed: string | undefined = seeded();
        return seed === undefined
          ? undefined
          : used(chosen(quantity, seed), quantity);
      }
      case "scattered": {
        const { key, value, deviation, bound } = quantity;
        const seed: string | undefined = seeded();
        // Without a seed or a skill the performance hits the number aimed at.
        const spread: number | undefined = typeof deviation === "number"
          ? deviation
          : settleRange(deviation, proficiency);
        const miss: number = seed === undefined || spread === undefined
          ? 0
          : drawMiss(seed, { performer, action, occurrence }, key, spread, bound)[0];
        return used(value + miss, {
          key,
          source: typeof deviation === "number"
            ? {
                type: "derived",
                formula: "The stated value and a miss drawn at the stated deviation",
                from: [],
              }
            : deviation.range.source,
        });
      }
      case "anticipation": {
        const { of, discipline, skill } = quantity;
        const range = discipline?.mechanisms?.[of === "gaze" ? "quietEye" : "anticipation"] ??
          ANTICIPATION_RANGES[of];
        return used(ranged({ range, skill }), range);
      }
      case "latency": {
        const { discipline, skill, sense = "seen", stimulus, repeat = 0 } = quantity;
        const named: string = stimulus === undefined ? "null" : `s:${stimulus}`;
        const range = discipline?.mechanisms?.reaction?.[sense];
        if (range)
          return used(ranged({ range, skill, repeat }, `${range.key}:${named}`), range);
        const seed: string | undefined = seeded();
        return seed === undefined
          ? undefined
          : used(
              responseDelay(
                "reaction",
                stream(seed, "latency", sense, named, String(repeat)),
                actor!.profile?.attributes?.morale,
                0,
                sense,
              ),
              {
                key: `variation.reaction.${sense}`,
                source: {
                  type: "cited",
                  citation: "Woods et al. 2015, Front Hum Neurosci 9:131, Tables 1 and 2",
                },
              },
            );
      }
      case "fault": {
        const { key, discipline, skill } = quantity;
        const fault = discipline?.faults?.find((item) => item.key === key);
        if (!fault) return undefined;
        const { weight, chance } = fault;
        if (chance) {
          const share: number | undefined = settleRange(
            { range: chance, skill },
            proficiency,
          );
          const seed: string | undefined = seeded();
          if (
            share === undefined ||
            (seed === undefined &&
            share > 0 &&
            share < 1)
          )
            return undefined;
          if (share <= 0 || (share < 1 &&
            even(seed!, "fault", key) >= share))
            return used(0, weight);
        }
        return used(ranged({ range: weight, skill }), weight);
      }
      case "default":
        return undefined;
    }
  }
  return {
    uses: () => [...uses.values()],
    settle(quantity) {
      const use: Variation.IUse | undefined = read(quantity);
      if (!use) return undefined;
      const part: string = quantity.type === "latency"
        ? `${quantity.stimulus ?? ""}\0${quantity.repeat ?? 0}`
        : quantity.type === "range"
          ? `${quantity.repeat ?? 0}\0${quantity.share ?? 1}`
          : "";
      uses.set(`${use.key}\0${part}`, use);
      return use.value;
    },
  };
}
export namespace prepareQuantities {
  export interface IPrepared {
    /** The number a declaration stands for, or undefined when nothing settles it. */
    settle(quantity: Context.IData<Quantity>): number | undefined;

    /** Every number settled so far, with its source. */
    uses(): readonly Variation.IUse[];
  }
}
