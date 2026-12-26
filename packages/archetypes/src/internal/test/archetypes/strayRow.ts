/** How far an outline reaches along both axes of its section and against them, metres. */
export type Reach = readonly [u: number, v: number, backU: number, backV: number];

export interface IRow {
  readonly at: number;
  readonly reach: Reach;
}

export interface IStatedRow extends IRow {
  /** Whether the next stated outline is the same one. */
  readonly level: boolean;
}

/** What rounding leaves of a sum over the sections of a loft. */
export const rounding = (size: number): number => 64 * Number.EPSILON * Math.max(1, Math.abs(size));

/**
 * The worst row of a drawn loft that leaves its stated sections: one that reaches beyond both
 * of its neighbours, or that reaches less far between two equal ones.
 *
 * @param stated The sections of the declaration up their axis, with straight sides.
 */
export function strayRow(stated: readonly IStatedRow[], drawn: readonly IRow[]): string | undefined {
  let [worst, text]: [number, string | undefined] = [0, undefined];
  for (const { at, reach } of drawn) {
    const above = stated.findIndex((row) => row.at >= at - rounding(at));
    const high = stated[above]!;
    const low = high.at <= at + rounding(at) ? high : stated[above - 1]!;
    for (const [way, own] of reach.entries()) {
      const most = Math.max(low.reach[way]!, high.reach[way]!);
      const beyond = low === high || low.level ? Math.abs(own - most) : own - most;
      if (beyond <= Math.max(worst, rounding(most))) continue;
      worst = beyond;
      text = `reaches ${own} for ${most} toward ${["u", "v", "-u", "-v"][way]} at ${at}`;
    }
  }
  return text;
}
