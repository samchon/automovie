import { length } from "./length";

/*
 * The unit vector along `a`, refusing a vanishing one.
 */
export function limitSubdivisionRingUnit(
  a: readonly number[],
  vertex: number,
): number[] {
  const size: number = length(a);
  if (size <= 0)
    throw new Error(
      `subdivision limit normal at vertex ${vertex} is undefined`,
    );
  return a.map((x: number): number => x / size);
}
