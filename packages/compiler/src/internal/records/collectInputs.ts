import type { IBasis } from "./IBasis";
import type { IEdge } from "./IEdge";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";

/**
 * List everything in the declarations that an answer rests on, each place once.
 *
 * What stands in an inline declaration that a computation on the way added is left
 * out. Its content follows from the code and from what was read before it.
 *
 * It is made of what the answers that the record read rest on, so answers that share one of them
 * walk below it once.
 *
 * Returns `null` when an `index` read occurred under an active overlay, because
 * overlay-dependent collection membership cannot be faithfully replayed from
 * base-forest `IRead` rows alone.
 *
 * @param known What was found of the records so far, over the same declarations. It is filled further.
 * @reference [Salsa](https://github.com/salsa-rs/salsa): collecting minimum leaf input edges while eliding intermediate derived queries.
 */
export function collectInputs(
  record: IRecord,
  known: Map<IRecord, IBasis>,
): readonly IRead[] | null {
  const { isOpen, reads }: IBasis = basisOf(record);
  return isOpen ? null : [...reads.values()];

  function basisOf(from: IRecord): IBasis {
    const found: IBasis | undefined = known.get(from);
    if (found !== undefined && found.edges === from.edges) return found;
    const made: IBasis = join(from.edges);
    known.set(from, made);
    return made;
  }

  function join(edges: readonly IEdge[]): IBasis {
    // A record that adds nothing to what it read hands on the same map.
    let reads: ReadonlyMap<string, IRead> = NOTHING;
    let own: Map<string, IRead> | undefined;
    let isIndexed: boolean = false;
    for (const edge of edges) {
      const isLaid: boolean = edge.inner.length > 0;
      const isInside = (root: string | undefined): boolean =>
        isLaid && root !== undefined && edge.inner.some(({ key }) => key === root);
      if (edge.type === "record") {
        const below: IBasis = basisOf(edge.record);
        if (below.isOpen || (isLaid && below.isIndexed))
          return { edges, reads: NOTHING, isIndexed: true, isOpen: true };
        isIndexed ||= below.isIndexed;
        if (below.reads === reads) continue;
        if (reads.size === 0 && !isLaid) {
          reads = below.reads;
          continue;
        }
        for (const [place, read] of below.reads)
          if (!reads.has(place) && !isInside(read.root)) add(place, read);
      } else if (edge.mode === "index" && isLaid) {
        return { edges, reads: NOTHING, isIndexed: true, isOpen: true };
      } else {
        isIndexed ||= edge.mode === "index";
        if (isInside(edge.root)) continue;
        const { collection, root, id, path, mode, digest }: IRead = edge;
        const place: string = JSON.stringify([
          collection,
          id ?? null,
          path,
          mode,
        ]);
        if (!reads.has(place))
          add(place, { collection, root, id, path, mode, digest });
      }
    }
    return { edges, reads, isIndexed, isOpen: false };

    function add(place: string, read: IRead): void {
      if (own === undefined) {
        own = new Map(reads);
        reads = own;
      }
      own.set(place, read);
    }
  }
}

const NOTHING: ReadonlyMap<string, IRead> = new Map();
