import type { ILoftSkinNet } from "./ILoftSkinNet";

/**
 * Put the crossings at which one part comes out of another in their order along the rims.
 *
 * Two crossings follow each other where a face holds both. A rim is closed, or it ends where a
 * third part begins, with the crossing of the three as its last, and where the mesh or the coming
 * out ends.
 *
 * @returns The numbers of the crossings along each rim.
 */
export function chainLoftRims(indices: Uint32Array, owners: Int32Array, crossings: readonly ILoftSkinNet.ICrossing[]): readonly {
  readonly order: readonly number[];
  readonly closed: boolean;
}[] {
  const numbers: Map<string, number> = new Map(
    crossings.map(({ vertices }, i) => [vertices.join(), i]),
  );
  const numberOf = (one: number, other: number): number | undefined => numbers.get(
    `${Math.min(one, other)},${Math.max(one, other)}`,
  );
  const links: Map<number, number[]> = new Map();
  const link = (one: number | undefined, other: number | undefined): void => {
    if (one === undefined || other === undefined) return;
    for (const [from, to] of [[one, other], [other, one]] as const)
      links.set(from, [...links.get(from) ?? [], to]);
  };
  for (let f: number = 0; f < indices.length; f += 3) {
    const [a, b, c] = [indices[f]!, indices[f + 1]!, indices[f + 2]!];
    const across: readonly (readonly [number, number])[] = ([[a, b], [b, c], [c, a]] as const).filter(
      ([one, other]) => owners[one] !== owners[other],
    );
    if (across.length === 2)
      link(numberOf(...across[0]!), numberOf(...across[1]!));
    else if (across.length === 3)
      for (const edge of across)
      link(numbers.get([a, b, c].join()), numberOf(...edge));
  }

  /** The two parts and the one of them that comes out, or null for a crossing that is on no rim. */
  const kindOf = (i: number): string | null => {
    const { on, meets, comes } = crossings[i]!;
    return meets && comes
      ? `${on[0]!.part},${on[1]!.part},${comes.which}`
      : null;
  };
  const seen: Set<number> = new Set();
  const rims: { order: number[]; closed: boolean }[] = [];
  for (const start of crossings.keys()) {
    const kind: string | null = kindOf(start);
    if (kind === null || seen.has(start)) continue;
    seen.add(start);
    const trace = (
      first: number | undefined,
    ): { found: number[]; closed: boolean } => {
      const found: number[] = [];
      let [last, now]: [number, number | undefined] = [start, first];
      while (now !== undefined && !seen.has(now) && kindOf(now) === kind) {
        seen.add(now);
        found.push(now);
        const from: number = last;
        last = now;
        now = links.get(now)!.find((other) => other !== from);
      }
      if (
        now !== undefined &&
        crossings[now]!.vertices.length === 3 &&
        crossings[now]!.meets
      )
        found.push(now);
      return { found, closed: now === start && found.length > 1 };
    };
    const [first, second]: readonly number[] = links.get(start) ?? [];
    const forth = trace(first);
    rims.push(
      forth.closed
        ? { order: [start, ...forth.found], closed: true }
        : {
            order: [...trace(second).found.reverse(), start, ...forth.found],
            closed: false,
          },
    );
  }
  return rims;
}
