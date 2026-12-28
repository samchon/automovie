import assert from "node:assert/strict";
import { test } from "vitest";

import { packHumanHairTiles } from "./packHumanHairTiles";

/** Whether strips fit at a density, by the rules of the shelves alone. */
function fits(strips: readonly { width: number; length: number }[], size: number, gap: number, density: number): boolean {
  let [x, y, shelf]: [number, number, number] = [0, 0, 0];
  const sorted: readonly { width: number; length: number }[] = [...strips].sort(
    (a: { width: number; length: number }, b: { width: number; length: number }): number => b.length - a.length,
  );
  for (const { width, length } of sorted) {
    const [w, h]: [number, number] =
      [Math.max(4, Math.floor(density * width)) + 2 * gap, Math.max(4, Math.floor(density * length / 8)) + 2 * gap];
    if (w > size) return false;
    if (x + w > size) [x, y, shelf] = [0, y + shelf, 0];
    if (shelf === 0) shelf = h;
    if (y + shelf > size) return false;
    x += w;
  }
  return true;
}

test("the areas of the strips find the finest texel in a few packings", (): void => {
  for (const [count, thin, long, size] of [[40, 0.0004, 0.02, 512], [900, 0.00001, 0.004, 2048], [7, 0.004, 0.05, 1024]] as const) {
    let widths: number = 0;
    const strips = Array.from({ length: count }, (_, i) => ({
      get width(): number {
        ++widths;
        return 0.005 + thin * i;
      },
      length: 0.1 + long * (i % 5),
    }));
    const { size: edge, tiles } = packHumanHairTiles(strips, size, 2);
    // One reading measures the strips. Each packing reads every width once.
    const packings: number = widths / count - 1;
    assert.equal(edge, size);
    // The longest side bounds the texels that a finer picture could gain. The halving that stood here took a packing for each
    // power of two up to this number, which is 9 for the first strips and 10 and 11 for the others.
    const longest: number = Math.max(...strips.map(({ width, length }) => Math.max(width, length / 8)));
    const widest: number = Math.max(...strips.map(({ width }) => width));
    const halvings: number = Math.ceil(Math.log2(size / widest * longest));
    assert.ok(packings <= 7 && packings < halvings, `${packings} packings of ${count} strips and not ${halvings}`);
    // The density of the pictures, from the widest one, and a finer one by two texels that no longer fits.
    const at: number = strips.findIndex(({ width }) => width === widest);
    const least: number = tiles[at]!.width / widest;
    assert.ok(fits(strips, size, 2, least), `${least}`);
    const finer: number[] = [2, 3, 4].map((texels) => least + 1 / widest + texels / longest);
    assert.ok(finer.every((density) => !fits(strips, size, 2, density)), `${count} strips at ${least}`);
  }
});
