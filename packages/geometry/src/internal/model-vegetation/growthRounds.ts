import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import type { IGrowthRule } from "./IGrowthRule";
import { growthRoots } from "./growthRoots";

/**
 * Count the limbs of a growth without `growthFaults`, round by round and kind by kind,
 * before the first one is grown.
 *
 * No growth of the rule has more limbs of a kind in a round, or a longer one, whatever
 * its seed, age or form: each kind counts as if all of a round were as large as the
 * largest. A reader that has enough stops reading.
 */
export function* growthRounds(
  rule: IGrowthRule,
): Generator<growthRounds.IKind> {
  const { limbs, rounds, least = 0 } = rule;
  let pending: Map<string, ICrowd> = new Map();
  for (const root of growthRoots(rule))
    add(pending, { ...root, start: 0, shorter: 0 }, { count: 1, size: 1 });
  for (let depth: number = 0; depth < rounds && pending.size; ++depth) {
    const next: Map<string, ICrowd> = new Map();
    for (const [name, crowd] of pending) {
      const { length, sections, bears = [] } = limbs[name]!;
      yield {
        depth,
        limb: name,
        count: crowd.count,
        length: length * crowd.size,
        sections,
      };
      if (depth + 1 < rounds)
        for (const bearing of bears) add(next, bearing, crowd);
    }
    pending = next;
  }

  function add(
    into: Map<string, ICrowd>,
    { limb, count = 1, start = 0, size = 1, shorter = 0, chance = 1, vary }: IAutoMovieModelShapePattern.IBearing,
    by: ICrowd,
  ): void {
    const largest: number = by.size *
      size *
      (1 -
      shorter * start) *
      (1 +
      (vary?.size ??
      0));
    const reach: number = limbs[limb]!.length * largest;
    if (count === 0 || chance === 0 || reach <= 0 || reach < least) return;
    const beside: ICrowd | undefined = into.get(limb);
    into.set(limb, {
      count: by.count * count + (beside?.count ?? 0),
      size: Math.max(largest, beside?.size ?? 0),
    });
  }
}
export namespace growthRounds {
  /** All limbs of one kind that as many others bear one after another. */
  export interface IKind {
    /** How many bear each of them. */
    readonly depth: number;

    readonly limb: string;

    /** At most as many. */
    readonly count: number;

    /** The longest one's length, in the unit of the growth. */
    readonly length: number;

    /** Sections of each. */
    readonly sections: number;
  }
}

/** Limbs of one kind in one round. */
interface ICrowd {
  readonly count: number;

  /** The largest one's size over a full one of its kind. */
  readonly size: number;
}
