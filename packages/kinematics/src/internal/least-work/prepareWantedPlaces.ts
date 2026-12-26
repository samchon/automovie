import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { sameContent } from "../frame-reading/sameContent";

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
  const frameOf = (statement: number, slot: number): unknown => {
    const { statement: other, frames } = statements[statement]!;
    if (other.type !== "addition") return null;
    // Each frame of the list stands before the one whose axes its shift has.
    return frames[2 *
      other.on.slice(0, slot).filter(({ type }): boolean => type === "frame").length];
  };
  /** The places that additions want, those of one frame together. */
  const listShared = (): readonly IShared[] => {
    const groups: IShared[] = [];
    for (const one of wanted) {
      const frame: unknown = frameOf(one.statement, one.target);
      if (frame === null) continue;
      const group: IShared | undefined = groups.find((other) => sameContent(other.frame, frame));
      if (group === undefined) groups.push({ frame, places: [one] });
      else group.places.push(one);
    }
    return groups;
  };
  let shared: readonly IShared[] | undefined;
  return (number, target) => {
    const stated: IWanted | undefined = own.get(`${number}/${target}`);
    if (stated !== undefined) return stated;
    const frame: unknown = frameOf(number, target);
    if (frame === null) return null;
    shared ??= listShared();
    const first: IWanted | undefined = shared
      .find((one) => sameContent(one.frame, frame))
      ?.places.find(({ statement }) => statement < number);
    return first === undefined ? null : { ...first, statement: number, target };
  };
}

interface IShared {
  readonly frame: unknown;
  readonly places: IWanted[];
}

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;
