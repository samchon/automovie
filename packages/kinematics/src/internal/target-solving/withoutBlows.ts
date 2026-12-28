import { bodyOfLink } from "../frame-owners/bodyOfLink";
import type { solidsAt } from "./solidsAt";

/** The solids to keep apart without those of the bodies that are about to strike each other. */
export function withoutBlows(
  solidsOf: ReturnType<typeof solidsAt>,
  blows: readonly (readonly [number, number])[],
): ReturnType<typeof solidsAt> {
  return (second, side, open, alternate, tell, known) => {
    const found = solidsOf(second, side, open, alternate, tell, known);
    if (found === null) return null;
    const { solids, first } = found;
    const pairs = solids.pairs.filter(({ pair }) => {
      const [a, b] = [bodyOfLink(first, pair.a), bodyOfLink(first, pair.b)];
      return !blows.some(([one, other]) => (a === one && b === other) || (a === other && b === one));
    });
    return { solids: { ...solids, pairs }, first };
  };
}
