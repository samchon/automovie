import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { indexTies } from "./indexTies";
import { rigTies } from "./rigTies";

/**
 * Expand an attachment chain through the open ends of its rig laws.
 * All holders of one staging share the declared index. A rig bound
 * differently for this leg replaces just its own laws.
 */
export function prepareChainTies(): (
  timed: Pick<ITimed, "reads" | "staging" | "rigs">,
  body: number,
  open: ReadonlySet<number>,
  chain: Set<number>,
) => void {
  let source: ITimed["reads"] | undefined;
  let declared: IIndex | undefined;
  const bound = new Map<number, { readonly rig: IAutoMovieResolvedRig; readonly index: IIndex }>();
  return ({ reads, staging, rigs }, body, open, chain) => {
    if (source !== reads) {
      source = reads;
      declared = undefined;
      bound.clear();
    }
    const rig = staging.bodies[body]!.rig;
    let index: IIndex;
    if (rigs === undefined || rigs[body] === rig) {
      declared ??= prepare(reads.ties);
      index = declared;
    } else {
      let previous = bound.get(body);
      if (previous?.rig !== rig) {
        previous = { rig, index: prepare(rigTies(staging, reads.roots, body)) };
        bound.set(body, previous);
      }
      index = previous.index;
    }
    if (index.incident.size === 0) return;
    const base = reads.roots[body]! + 1;
    const used = new Set<number>();
    // The Set iterator reaches every new member. A closed chain visits
    // each law once and a frozen coordinate never opens another branch.
    for (const coordinate of chain)
      for (const row of index.incident.get(base + coordinate) ?? []) {
        if (used.has(row)) continue;
        used.add(row);
        for (const number of index.ties[row]!.unknowns)
          if (open.has(number - base)) chain.add(number - base);
      }
  };
}

interface IIndex {
  readonly incident: ReturnType<typeof indexTies>;
  readonly ties: Parameters<typeof indexTies>[0];
}

function prepare(ties: IIndex["ties"]): IIndex {
  return { ties, incident: indexTies(ties) };
}
