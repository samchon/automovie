import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { offsetOutline } from "./offsetOutline";

const points = (rows: readonly (readonly [number, number])[]): IAutoMovieVector2[] => rows.map(([x, y]) => ({ x, y }));

function close(actual: readonly IAutoMovieVector2[] | null, expected: readonly (readonly [number, number])[]): void {
  assert.equal(actual?.length, expected.length);
  for (const [i, [x, y]] of expected.entries())
    assert.ok(Math.hypot(actual![i]!.x - x, actual![i]!.y - y) < 1e-12, `corner ${i} lies at ${actual![i]!.x}, ${actual![i]!.y}`);
}

test("every side of a ring lies the distance within it, at outer and at inner corners", (): void => {
  close(offsetOutline(points([[0, 0], [4, 0], [4, 3], [0, 3]]), 0.5, false), [[0.5, 0.5], [3.5, 0.5], [3.5, 2.5], [0.5, 2.5]]);
  close(offsetOutline(points([[0, 0], [4, 0], [4, 1], [1, 1], [1, 3], [0, 3]]), 0.3, false),
    [[0.3, 0.3], [3.7, 0.3], [3.7, 0.7], [0.7, 0.7], [0.7, 2.7], [0.3, 2.7]]);
});

test("a cut or rounded corner tighter than the distance comes out sharp", (): void => {
  close(offsetOutline(points([[0, 0], [3.9, 0], [4, 0.1], [4, 3], [0, 3]]), 0.5, false),
    [[0.5, 0.5], [3.5, 0.5], [3.5, 2.5], [0.5, 2.5]]);
  const rounded: IAutoMovieVector2[] = [[3.8, 0.2, 3], [3.8, 2.8, 0], [0.2, 2.8, 1], [0.2, 0.2, 2]].flatMap(([x, y, quarter]) =>
    Array.from({ length: 7 }, (_, i): IAutoMovieVector2 => ({
      x: x! + 0.2 * Math.cos((quarter! + i / 6) * Math.PI / 2), y: y! + 0.2 * Math.sin((quarter! + i / 6) * Math.PI / 2),
    })));
  const sharp = offsetOutline(rounded, 0.5, false)!;
  assert.deepEqual(sharp.map(({ x, y }) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]).sort(),
    [[0.5, 0.5], [0.5, 2.5], [3.5, 0.5], [3.5, 2.5]]);
  // A distance below the rounding keeps every side of it.
  assert.equal(offsetOutline(rounded, 0.1, false)!.length, 28);
});

test("a ring that closes up leaves nothing", (): void => {
  assert.equal(offsetOutline(points([[0, 0], [4, 0], [4, 3], [0, 3]]), 1.5, false), null);
  assert.equal(offsetOutline(points([[0, 0], [4, 0], [4, 1], [1, 1], [1, 3], [0, 3]]), 0.6, false), null);
});

test("an open run ends square to its first and last side", (): void => {
  close(offsetOutline(points([[2, 3], [0, 3], [0, 0], [2, 0]]), 0.5, true), [[2, 2.5], [0.5, 2.5], [0.5, 0.5], [2, 0.5]]);
  close(offsetOutline(points([[0, 0], [2, 0]]), 0.5, true), [[0, 0.5], [2, 0.5]]);
  assert.equal(offsetOutline(points([[0.3, 3], [0, 3], [0, 0], [2, 0]]), 0.5, true), null);
});

test("removing vanishing edges updates only neighbour corners instead of all corners", (): void => {
  const measure = (arcSteps: number): { readonly reads: number; readonly result: IAutoMovieVector2[] | null } => {
    let reads: number = 0;
    const rounded: IAutoMovieVector2[] = [[3.8, 0.2, 3], [3.8, 2.8, 0], [0.2, 2.8, 1], [0.2, 0.2, 2]].flatMap(
      ([cx, cy, quarter]) =>
        Array.from({ length: arcSteps }, (_, i): IAutoMovieVector2 => {
          const x: number = cx! + 0.2 * Math.cos((quarter! + i / (arcSteps - 1)) * Math.PI / 2);
          const y: number = cy! + 0.2 * Math.sin((quarter! + i / (arcSteps - 1)) * Math.PI / 2);
          return {
            get x(): number {
              ++reads;
              return x;
            },
            y,
          };
        }),
    );
    const result = offsetOutline(rounded, 0.5, false);
    return { reads, result };
  };
  const small = measure(12);
  const large = measure(36);
  assert.equal(small.result?.length, 4);
  assert.equal(large.result?.length, 4);
  // 3x vanishing edges: priority-queue neighbour update scales <= 4x, not ~9x.
  assert.ok(
    large.reads <= small.reads * 4.5,
    `expected sub-quadratic x reads across 48 (${small.reads}) vs 144 (${large.reads}) corners`,
  );
});
