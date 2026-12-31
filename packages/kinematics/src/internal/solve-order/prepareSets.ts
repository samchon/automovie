import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { partStaging } from "../movement-plan/partStaging";
import { prepareWays } from "../staging-reading/prepareWays";
import type { ISetReadings } from "./ISetReadings";
import { prepareOrder } from "./prepareOrder";
import { readSet } from "./readSet";

/**
 * Prepare to tell which bodies need each other under any set of statements of one staging.
 *
 * All movable freedoms in a participating component are open. No second is asked for,
 * so one preparation serves every setting of the times. Each set is read once.
 */
export function prepareSets(
  staging: IAutoMovieResolvedStaging,
  reads: IAutoMovieResolvedReads,
): IPreparedSets {
  const { bodies } = staging;
  const { roots } = reads;
  const groups = bodies.length > 1 ? partStaging({ staging, reads }) : null;
  const owners: Int32Array[] = [];
  for (const group of groups ?? [])
    for (const index of group.statements) owners[index] = group.bodies;
  const open: IAutoMovieResolvedPart.IUnknown[] = [];
  function openFor(active: Int32Array): readonly IAutoMovieResolvedPart.IUnknown[] {
    // A contact can ask about several components at once. Keep staging order.
    const participants = new Set<Int32Array>();
    if (groups) for (const number of active) participants.add(owners[number]!);
    const selected = groups === null
      ? [...bodies.keys()]
      : Array.from(participants).flatMap((group) => Array.from(group));
    if (participants.size > 1) selected.sort((a, b) => a - b);
    return selected.flatMap((body) => {
      const root = !bodies[body]!.fixed;
      const length = roots[body + 1]! - roots[body]! - 1;
      if (!root && !length) return [];
      open[body] ??= {
        body, root, coordinates: Int32Array.from({ length }, (_, index) => index),
      };
      return [open[body]];
    });
  }
  let order: ReturnType<typeof prepareOrder> | undefined;
  let ways: ReturnType<typeof prepareWays> | undefined;
  const known: Map<string, ISetReadings> = new Map<string, ISetReadings>();
  return {
    roots,
    groups,
    ways: (sources) => (ways ??= prepareWays(staging, roots, []))(sources),
    read: (active) => {
      const key: string = active.join();
      let answer: ISetReadings | undefined = known.get(key);
      if (answer === undefined) {
        order ??= prepareOrder(staging, reads);
        answer = readSet(staging, reads, order, openFor(active), active);
        known.set(key, answer);
      }
      return answer;
    },
  };
}

/** What a staging tells of its bodies without any second. */
interface IPreparedSets {
  /** Disjoint sets retain the staging's original body and statement numbers. */
  readonly groups: ReturnType<typeof partStaging> | null;
  /** The numbering of the unknowns, by `numberUnknowns`. */
  readonly roots: Int32Array;

  /** The ways of the staging with each body at its own place. */
  readonly ways: ReturnType<typeof prepareWays>;

  /** Who needs whom while some statements hold together, named by their numbers. */
  readonly read: (active: Int32Array) => ISetReadings;
}
