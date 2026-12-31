import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import { test } from "vitest";

import { countMath } from "../test/material/countMath";
import { proceduralOracle } from "../test/material/proceduralOracle";
import { proceduralCells } from "./proceduralCells";
import { readProceduralCellRank } from "./readProceduralCellRank";

/**
 * The stream whose cube at the origin holds its feature at its own corner.
 *
 * PCG3D takes three equal words `t` with 1664525 t + 1013904223 = 0 modulo 2^32
 * to three zeros, since every later product and shift of zeros is zero.
 */
function cornerStream(): [number, number, number] {
  // Each step doubles the correct low bits of the inverse of an odd number.
  let inverse: bigint = 1664525n;
  for (let step: number = 0; step < 5; ++step)
    inverse = BigInt.asUintN(32, inverse * (2n - 1664525n * inverse));
  const t: number = Number(BigInt.asUintN(32, -1013904223n * inverse));
  return [t, t, t];
}

test("a distance whose square vanishes keeps its length in either rank reader", (): void => {
  const key: [number, number, number] = cornerStream();
  assert.deepEqual(proceduralOracle.words([BigInt(key[0]), BigInt(key[1]), BigInt(key[2])]), [0n, 0n, 0n]);
  const stream = (): readonly [number, number, number] => key;
  const cases: readonly (readonly [at: proceduralOracle.ITriple, first: number])[] = [
    [[1e-200, 0, 0], 1e-200],
    [[3e-200, 4e-200, 0], 5e-200],
    [[2e-150, 3e-150, 6e-150], 7e-150],
    [[0, 0, 0], 0],
  ];
  for (const [at, first] of cases) {
    assert.ok(nclose(readProceduralCellRank(stream, 0, ...at, 1), first, ulps(first, 3)));
    // Every other feature of the 27 cubes, each a cube's corner plus its share of 2^32.
    const others: number[] = [];
    for (let n: number = 0; n < 27; ++n) {
      const cube: readonly number[] = [(n % 3) - 1, (Math.floor(n / 3) % 3) - 1, Math.floor(n / 9) - 1];
      if (n === 13) continue;
      const share: readonly bigint[] = proceduralOracle.words([
        BigInt.asUintN(32, BigInt(cube[0]!)) ^ BigInt(key[0]),
        BigInt.asUintN(32, BigInt(cube[1]!)) ^ BigInt(key[1]),
        BigInt.asUintN(32, BigInt(cube[2]!)) ^ BigInt(key[2]),
      ]);
      const [x, y, z]: number[] = share.map((own: bigint, axis: number): number => cube[axis]! + Number(own) / 2 ** 32);
      others.push(Math.hypot(x! - at[0], y! - at[1], z! - at[2]));
    }
    const second: number = Math.min(...others);
    const pair: readonly number[] = proceduralCells(stream, 0, ...at);
    assert.ok(nclose(pair[0]!, first, ulps(first, 3)));
    assert.ok(nclose(pair[1]!, second, 1e-15));
    assert.ok(nclose(readProceduralCellRank(stream, 0, ...at, 2), second, 1e-15));
  }
});

test("only a returned rank takes a root", (): void => {
  for (const count of [8, 16]) {
    const places: readonly proceduralOracle.ITriple[] = Array.from(
      { length: count },
      (_: unknown, i: number): proceduralOracle.ITriple => [i * 0.61, i * -0.37, i * 0.83 + 0.2],
    );
    const roots = (act: (at: proceduralOracle.ITriple) => unknown): number =>
      countMath("sqrt", (): void => places.forEach(act)).calls;
    assert.ok(roots((at) => readProceduralCellRank(3, 2, ...at, 1)) <= count);
    assert.ok(roots((at) => readProceduralCellRank(3, 2, ...at, 2)) <= count);
    assert.ok(roots((at) => proceduralCells(3, 2, ...at)) <= 2 * count);
    // A scan that measures lengths takes one for each of its 27 features.
    const scan: number = roots((at) =>
      proceduralOracle.distances(3, 2, at).map((length: number): number => Math.sqrt(length * length)),
    );
    assert.ok(scan > 2 * count);
  }
});
