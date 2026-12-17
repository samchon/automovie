import type { IHumanNativeSourceSampling } from "./IHumanNativeSourceSampling";

/**
 * Refine only emitted rows; every original cap row and requested path break survives.
 */
export function sampleHumanNativeSourceRows(metadata: IHumanNativeSourceSampling | undefined, stations: number[],
  domain: readonly [number, number]): number[] {
  if (metadata === undefined) return stations;
  const speed: number = metadata.maximumSpeed;
  if (speed <= 0 || metadata.materialBreaks.some(
    (s: number, k: number): boolean => s < domain[0] || s > domain[1] ||
      (k > 0 && s <= metadata.materialBreaks[k - 1]!)))
    throw new Error("native authority sampling bound/breaks unavailable");
  const base: number[] = [...new Set([...stations, ...metadata.materialBreaks])].sort(
    (a: number, b: number): number => a - b,
  );
  if (base.length < 2 || base[0]! < domain[0] || base.at(-1)! > domain[1])
    throw new Error("native authority sampling leaves its material domain");
  const cuts: number = Math.max(1, Math.ceil(speed));
  const result: number[] = [base[0]!];
  for (let k: number = 1; k < base.length; ++k) {
    const from: number = base[k -
      1]!, to: number = base[k]!, span: number = to -
      from;
    if (Math.abs(span) === Infinity || span <= 0 || !Number.isSafeInteger(cuts))
      throw new Error("native authority sampling interval unavailable");
    for (let j: number = 1; j <= cuts; ++j) {
      const s: number = j === cuts ? to : from + span * j / cuts;
      const previous: number = result.at(-1)!;
      if (
        Math.abs(s) === Infinity ||
        s <= previous ||
        s > to ||
        Math.abs(speed * (s - previous)) === Infinity ||
        speed * (s -
        previous) > span
      )
        throw new Error("native authority sampling row/speed is not representable");
      result.push(s);
    }
  }
  return result;
}
