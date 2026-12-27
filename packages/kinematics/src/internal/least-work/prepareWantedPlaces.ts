import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { numberFrames } from "../frame-reading/numberFrames";

/**
 * Prepare to tell where a path or a target of an addition wants its frame, or `null` when nobody told.
 *
 * All additions that move one frame give it one place together, and that is stated for the
 * first of them. Every other one is met by the same place.
 */
export function prepareWantedPlaces(
  { staging: { statements }, wanted }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "wanted">,
): IWantedReader {
  const own: Map<string, IWanted> = new Map();
  for (const one of wanted) {
    const name: string = `${one.statement}/${one.target}`;
    if (!own.has(name)) own.set(name, one);
  }
  let numberOf: ReturnType<typeof numberFrames> | undefined;
  const slots: Map<number, readonly (number | null)[]> = new Map();
  const frameOf = (statement: number, slot: number): number | null => {
    let numbers = slots.get(statement);
    if (!numbers) {
      const source = statements[statement];
      if (!source) return null;
      const { statement: other, frames } = source;
      if (other.type !== "addition") return null;
      let index = 0;
      numbers = other.on.map((target) => {
        if (target.type !== "frame") return null;
        const frame = frames[index];
        index += 2;
        return frame ? (numberOf ??= numberFrames())(frame) : null;
      });
      slots.set(statement, numbers);
    }
    return numbers[slot] ?? null;
  };
  const listShared = (): ReadonlyMap<number, readonly IWanted[]> => {
    const groups: Map<number, IWanted[]> = new Map();
    for (const one of wanted) {
      const frame = frameOf(one.statement, one.target);
      if (frame === null) continue;
      const group = groups.get(frame);
      // Only a new smallest statement can win for a consumer that
      // did not already select an earlier occurrence in wanted order.
      if (!group) groups.set(frame, [one]);
      else if (one.statement < group[group.length - 1]!.statement)
        group.push(one);
    }
    return groups;
  };
  let shared: ReturnType<typeof listShared> | undefined;
  const source = (number: number, target: number): IWanted | null => {
    if (wanted.length === 0) return null;
    const stated = own.get(`${number}/${target}`);
    if (stated !== undefined) return stated;
    const frame = frameOf(number, target);
    if (frame === null) return null;
    shared ??= listShared();
    const group = shared.get(frame);
    if (!group) return null;
    let low = 0;
    let high = group.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (group[middle]!.statement < number) high = middle;
      else low = middle + 1;
    }
    return group[low] ?? null;
  };
  const selected: Map<number, Map<number, IWanted | null>> = new Map();
  const origin = (number: number, target: number): IWanted | null => {
    let row = selected.get(number);
    if (!row) {
      row = new Map();
      selected.set(number, row);
    }
    const known: IWanted | null | undefined = row.get(target);
    if (known !== undefined) return known;
    const found: IWanted | null = source(number, target);
    row.set(target, found);
    return found;
  };
  return Object.assign((number: number, target: number): IWanted | null => {
    const first: IWanted | null = origin(number, target);
    return first === null || first.statement === number
      ? first : { ...first, statement: number, target };
  }, { origin, selected });
}

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;

/** A consumer sees its own slot. The next look compares the original occurrences, including absence. */
interface IWantedReader {
  (number: number, target: number): IWanted | null;
  readonly origin: (number: number, target: number) => IWanted | null;
  readonly selected: ReadonlyMap<number, ReadonlyMap<number, IWanted | null>>;
}
