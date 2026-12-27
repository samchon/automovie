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
): (number: number, target: number) => IWanted | null {
  const own: Map<string, IWanted> = new Map();
  for (const one of wanted) {
    const name: string = `${one.statement}/${one.target}`;
    if (!own.has(name)) own.set(name, one);
  }
  const numberOf = numberFrames();
  const slots = new Map<number, readonly (number | null)[]>();
  const frameOf = (statement: number, slot: number): number | null => {
    let numbers = slots.get(statement);
    if (!numbers) {
      const { statement: other, frames } = statements[statement]!;
      if (other.type !== "addition") return null;
      let index = 0;
      numbers = other.on.map((target) => {
        if (target.type !== "frame") return null;
        const frame = frames[index];
        index += 2;
        return frame ? numberOf(frame) : null;
      });
      slots.set(statement, numbers);
    }
    return numbers[slot] ?? null;
  };
  const listShared = () => {
    const groups = new Map<number, IWanted[]>();
    for (const one of wanted) {
      const frame = frameOf(one.statement, one.target);
      if (frame === null) continue;
      const group = groups.get(frame);
      if (group) group.push(one);
      else groups.set(frame, [one]);
    }
    return groups;
  };
  let shared: ReturnType<typeof listShared> | undefined;
  return (number, target) => {
    const stated = own.get(`${number}/${target}`);
    if (stated !== undefined) return stated;
    const frame = frameOf(number, target);
    if (frame === null) return null;
    shared ??= listShared();
    const first = shared.get(frame)?.find(
      ({ statement }) => statement < number,
    );
    return first === undefined ? null : { ...first, statement: number, target };
  };
}

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;
