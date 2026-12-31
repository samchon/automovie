import { prepareSolidReader } from "../statement-measuring/prepareSolidReader";
import type { IPoseSolids } from "./IPoseSolids";

/**
 * Keep one ordered set of distances while posing targets on the same movement.
 * Pairs may be rebuilt each second. Own their numbers and gap values, but share
 * the immutable prepared bodies. Each pose still supplies its own places and cutoff.
 */
export function prepareTargetReader() {
  let last: {
    readonly bodies: Solids["bodies"];
    readonly rows: readonly Row[];
    readonly reader: ReturnType<typeof prepareSolidReader>;
  } | undefined;
  return (solids: Solids) => {
    const { bodies, pairs } = solids;
    if (
      last === undefined || last.bodies !== bodies || last.rows.length !== pairs.length ||
      !last.rows.every(({ a, b, type, gap, first, second }, i) => {
        const { pair, selected } = pairs[i]!;
        return pair.a === a && pair.b === b && pair.type === type && Object.is(pair.gap, gap) &&
          selected?.a === first && selected?.b === second;
      })
    )
      last = {
        bodies,
        rows: pairs.map(({ pair, selected }) => ({ ...pair, first: selected?.a, second: selected?.b })),
        reader: prepareSolidReader(solids),
      };
    const { numbers, width, read } = last.reader;
    // Preparing the whole list always supplies a reader. Its distinct rows
    // have stable numbers even when a later pose drops a prefix of the list.
    return {
      width,
      read: (places: Float64Array, near: number, selection?: readonly number[]) =>
        read!(places, near, selection ? selection.map((i) => numbers[i]!) : numbers),
    };
  };
}

type Solids = IPoseSolids["solids"];
type Row = Solids["pairs"][number]["pair"] & {
  readonly first: Solids["bodies"] | undefined;
  readonly second: Solids["bodies"] | undefined;
};
