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
  const vertexCount: number = owners.length;
  const useNumericPairs: boolean = vertexCount < 94906265;
  const pairNumbers: Map<number | string, number> = new Map();
  const tripleNumbers: Map<string, number> = new Map();
  const pairKey = (one: number, other: number): number | string => {
    const low: number = one < other ? one : other;
    const high: number = one < other ? other : one;
    return useNumericPairs ? low * vertexCount + high : `${low},${high}`;
  };
  for (let i: number = 0; i < crossings.length; ++i) {
    const vertices = crossings[i]!.vertices;
    if (vertices.length === 2)
      pairNumbers.set(pairKey(vertices[0]!, vertices[1]!), i);
    else tripleNumbers.set(vertices.join(), i);
  }
  const links: Map<number, number[]> = new Map();
  const link = (one: number | undefined, other: number | undefined): void => {
    if (one === undefined || other === undefined) return;
    const listA: number[] | undefined = links.get(one);
    if (listA) listA.push(other);
    else links.set(one, [other]);
    const listB: number[] | undefined = links.get(other);
    if (listB) listB.push(one);
    else links.set(other, [one]);
  };
  for (let f: number = 0; f < indices.length; f += 3) {
    const a: number = indices[f]!;
    const b: number = indices[f + 1]!;
    const c: number = indices[f + 2]!;
    const oa: number = owners[a]!;
    const ob: number = owners[b]!;
    const oc: number = owners[c]!;
    if (oa === ob && ob === oc) continue;
    const ab: boolean = oa !== ob;
    const bc: boolean = ob !== oc;
    const ca: boolean = oc !== oa;
    if (ab && bc && ca) {
      const triple: number | undefined = tripleNumbers.get(`${a},${b},${c}`);
      link(triple, pairNumbers.get(pairKey(a, b)));
      link(triple, pairNumbers.get(pairKey(b, c)));
      link(triple, pairNumbers.get(pairKey(c, a)));
    } else if (ab && bc) {
      link(pairNumbers.get(pairKey(a, b)), pairNumbers.get(pairKey(b, c)));
    } else if (bc && ca) {
      link(pairNumbers.get(pairKey(b, c)), pairNumbers.get(pairKey(c, a)));
    } else if (ca && ab) {
      link(pairNumbers.get(pairKey(c, a)), pairNumbers.get(pairKey(a, b)));
    }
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
