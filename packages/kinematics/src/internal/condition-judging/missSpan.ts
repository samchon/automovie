import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasureSpan } from "../motion-measuring/IMeasureSpan";

/**
 * By how much the values of a span miss what is asked of them, as shares of the tolerance.
 *
 * A value that shall lie within the bounds misses by the way back to them. One that shall
 * not lie there misses by the way to the nearer of them.
 *
 * @param holds False when the values shall not lie within the bounds.
 * @param half Half the distance of two bounds that never change, or infinity. No value lies
 * deeper between them.
 */
export function missSpan(
  { above, below }: Pick<IMeasureSpan, "above" | "below">,
  holds: boolean,
  half: number,
  tolerance: number,
): IEnclosed {
  const given: readonly IEnclosed[] = [above, below].filter(
    (one) => one !== null,
  );
  const miss = (numbers: readonly number[]): number =>
    Math.max(0, holds ? Math.max(...numbers.map((one) => -one)) : Math.min(half, ...numbers)) /
      tolerance;
  const read = (key: keyof IEnclosed): number => miss(
    given.map((one) => one[key]),
  );
  // What keeps the values inside of the bounds grows as they are missed less.
  return {
    least: read(holds ? "most" : "least"),
    most: read(holds ? "least" : "most"),
    first: read("first"),
    last: read("last"),
  };
}
