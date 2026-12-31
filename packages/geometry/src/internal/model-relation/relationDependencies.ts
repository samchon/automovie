import type { IAutoMovieModelProducts, IAutoMovieRigChannel } from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IStatedPoseCoupling } from "../model-runtime/IStatedPoseCoupling";
import { statedPoseCouplings } from "../model-runtime/statedPoseCouplings";
import type { IRelationDependencies } from "./IRelationDependencies";

/** Degrees of a turn that has no end. */
const CIRCLE: readonly [number, number] = [0, 360];

/**
 * Read which coordinates of a model follow others and between which values the rest move,
 * from the sources and in the precedence of `modelState`.
 *
 * A channel without a range is read over the rows of the tables that it leads. A repeating
 * table is one round there, and any other one stays as it is beyond its outer rows.
 */
export function relationDependencies(
  record: Pick<IModelRecord, "joints" | "laws" | "statedRig">,
): IRelationDependencies {
  const joints: Map<string, IAutoMovieModelProducts.IJoint> = new Map(
    record.joints.map((joint) => [joint.id, joint]),
  );
  const laws: IJointLaw[] = [...(record.laws ?? [])];
  const loose: Map<string, IStatedPoseCoupling> = new Map();
  const stated: readonly IStatedPoseCoupling[] = statedPoseCouplings(
    record.joints,
    record.statedRig,
    new Set(laws.map(({ id }) => id)),
  );
  for (const coupling of stated) {
    const { id, leader, rows, ratio, push, oneWay } = coupling;
    laws.push({
      id,
      reversible: false,
      terms: [
        rows
          ? { type: "table", id: leader, table: rows }
          : { type: "ratio", id: leader, ratio: ratio! },
      ],
    });
    if (push || oneWay) loose.set(id, coupling);
  }

  const channels: Map<string, IAutoMovieRigChannel> = new Map();
  const unranged: Set<string> = new Set();
  for (const channel of record.statedRig?.channels ?? []) {
    // A pose reads a name that a joint has as that joint.
    if (joints.has(channel.id)) continue;
    channels.set(channel.id, channel);
    if (channel.range === null && channel.unit !== "deg")
      unranged.add(channel.id);
  }
  const rounds: Map<string, [number, number]> = new Map();
  if (unranged.size)
    for (const { terms } of laws)
      for (const term of terms) {
        if (term.type !== "table" || !unranged.has(term.id)) continue;
        const least: number = term.table[0]!.leader;
        const most: number = term.table.at(-1)!.leader;
        const round: [number, number] | undefined = rounds.get(term.id);
        if (!round) rounds.set(term.id, [least, most]);
        else {
          round[0] = Math.min(round[0], least);
          round[1] = Math.max(round[1], most);
        }
      }

  const known: Map<string, readonly IRelationDependencies.ITravel[]> = new Map();
  return { laws, loose, unranged, travels };

  function travels(id: string): readonly IRelationDependencies.ITravel[] {
    let found: readonly IRelationDependencies.ITravel[] | undefined = known.get(id);
    if (!found) {
      const channel: IAutoMovieRigChannel | undefined = channels.get(id);
      found = channel
        ? [travelOfChannel(channel)]
        : joints.get(id)!.axes.map(({ range }) => ({
            range,
            // The parts of a declared joint stand at its zero.
            rest: 0,
            ends: [...new Set([0, ...(range ?? [])])],
            span: range ?? CIRCLE,
          }));
      known.set(id, found);
    }
    return found;
  }

  function travelOfChannel(
    { id, unit, range, rest }: IAutoMovieRigChannel,
  ): IRelationDependencies.ITravel {
    if (range === null && unit === "deg")
      return { range, rest, ends: [rest], span: CIRCLE };
    const span: readonly [number, number] = range
      ? [range.least, range.most]
      : (rounds.get(id) ?? [rest, rest]);
    return { range: range && span, rest, ends: [...new Set([rest, ...span])], span };
  }
}
