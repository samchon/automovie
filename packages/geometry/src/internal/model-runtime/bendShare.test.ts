import type { IAutoMovieModelBend } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sinBinary64 } from "../binary64/binary64Operations";
import { bendShare } from "./bendShare";

test("bendShare locates intervals by binary search with bit-for-bit parity to linear scan", (): void => {
  const count: number = 256;
  const plain: IAutoMovieModelBend.IRow[] = Array.from({ length: count }, (_, i) => ({
    at: i / (count - 1),
    bend: 1 + 0.5 * sinBinary64(i * 0.1),
  }));
  let counting: boolean = false;
  let atReads: number = 0;
  const tracked: IAutoMovieModelBend.IRow[] = plain.map((row) => ({
    get at(): number {
      if (counting) ++atReads;
      return row.at;
    },
    bend: row.bend,
  }));
  const read = bendShare(tracked);
  const most: number = Math.max(...plain.map(({ bend }) => Math.abs(bend)));
  const linear = (at: number): number => {
    const next: number = plain.findIndex((row) => row.at >= at);
    if (next < 0) return plain.at(-1)!.bend / most;
    if (next === 0) return plain[0]!.bend / most;
    const a = plain[next - 1]!;
    const b = plain[next]!;
    return (a.bend + ((b.bend - a.bend) * (at - a.at)) / (b.at - a.at)) / most;
  };
  counting = true;
  for (let q: number = 0; q < 64; ++q) {
    const at: number = -0.05 + (1.1 * q) / 63;
    assert.ok(Object.is(read(at), linear(at)), `mismatch at ${at}`);
  }
  // Old linear findIndex read ~8,192 rows across 64 queries; binary search reads <= 768.
  assert.ok(atReads <= 768, `expected <= 768 .at reads, got ${atReads}`);
});
