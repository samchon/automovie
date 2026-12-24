import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { sameContent } from "../frame-reading/sameContent";

/**
 * Find where a path or a target of an addition wants its frame, or `null` when nobody told.
 *
 * All additions that move one frame give it one place together, and that is stated for the
 * first of them. Every other one is met by the same place.
 */
export function wantedPlace(
  { staging: { statements }, wanted }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "wanted">,
  number: number,
  target: number,
): IWanted | null {
  const own: IWanted | undefined = wanted.find(
    (one: IWanted): boolean => one.statement === number && one.target === target,
  );
  if (own !== undefined) return own;
  const frameOf = (statement: number, slot: number): unknown => {
    const { statement: other, frames } = statements[statement]!;
    if (other.type !== "addition") return null;
    // Each frame of the list stands before the one whose axes its shift has.
    return frames[2 *
      other.on.slice(0, slot).filter(({ type }): boolean => type === "frame").length];
  };
  const frame: unknown = frameOf(number, target);
  if (frame === null) return null;
  const first: IWanted | undefined = wanted.find(
    (one: IWanted): boolean => one.statement < number && sameContent(frameOf(one.statement, one.target), frame),
  );
  return first === undefined ? null : { ...first, statement: number, target };
}

type IWanted = AutoMovieKinematicsBaseChecking.IWanted;
