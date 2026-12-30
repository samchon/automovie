import { decomposeFiniteBinary64 } from "./binary64Operations/decomposeFiniteBinary64";
import { decomposeBinary64Word } from "./decomposeBinary64Word";
import { readBinary64Word } from "./readBinary64Word";

/**
 * Place finite doubles on their finest common dyadic grid as exact integers.
 *
 * The grid exponent is the least among nonzero values, so no bit is lost. Zeros
 * map to zero. A supplied destination is overwritten and returned.
 */
export function finiteBinary64Grid(values: readonly number[], grid: bigint[] = []): bigint[] {
  // Snapshot each input once into the result space. The smallest nonzero
  // magnitude supplies the common exponent, including for subnormal data.
  grid.length = values.length;
  let least: number = 0;
  for (let i: number = 0; i < grid.length; ++i) {
    const value: number = values[i]!;
    const size: number = Math.abs(value);
    if (size > 0 && (least === 0 || size < least)) least = size;
    grid[i] = value === 0 ? 0n : readBinary64Word(value);
  }
  const common: number = decomposeFiniteBinary64(least).exponent;
  for (let i: number = 0; i < grid.length; ++i) {
    const word: bigint = grid[i]!;
    if (word === 0n) continue;
    const { significand, exponent } = decomposeBinary64Word(word);
    grid[i] = significand << BigInt(exponent - common);
  }
  return grid;
}
