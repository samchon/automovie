import type { IReading } from "./IReading";

/**
 * Tell whether two moments are one: by a name, by a second that both state, or by bounds of no
 * time between them, through any number of others.
 */
export function tieMoments(
  { moments, named, durations }: Pick<IReading, "moments" | "named" | "durations">,
): ((first: number, other: number) => boolean) & { readonly representative: (moment: number) => number } {
  const parents: Int32Array = Int32Array.from(
    moments,
    (_, moment: number): number => moment,
  );
  named.forEach((target: number, alias: number): void => unite(alias, target));
  const bySecond: Map<number, number> = new Map([[0, 0]]);
  moments.forEach(({ second }, moment: number): void => {
    if (second === null) return;
    const before: number | undefined = bySecond.get(second);
    if (before === undefined) bySecond.set(second, moment);
    else unite(before, moment);
  });
  for (const { from, to, least, most } of durations)
    if (least === 0 && most === 0) unite(from, to);
  return Object.assign(
    (first: number, other: number): boolean => find(first) === find(other),
    { representative: find },
  );

  function find(moment: number): number {
    const parent: number = parents[moment]!;
    if (parent === moment) return moment;
    const root: number = find(parent);
    parents[moment] = root;
    return root;
  }

  function unite(first: number, other: number): void {
    parents[find(other)] = find(first);
  }
}
