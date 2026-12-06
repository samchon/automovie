import type { IAutoMovieResolvedAssembly, IAutoMovieResolvedLayer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { assemblyOpeningReveal } from "./assemblyOpeningReveal";

function resolved(id: string, thickness: number, wrapsOpening: boolean): IAutoMovieResolvedLayer {
  return { id, thickness, wrapsOpening } as IAutoMovieResolvedLayer;
}

const WALL = {
  id: "wall", total: 0.15,
  layers: [resolved("plaster", 0.01, true), resolved("block", 0.1, false), resolved("render", 0.02, true), resolved("paint", 0.02, true)],
} as IAutoMovieResolvedAssembly;

void test("narrows the opening by the wrapping runs on both faces", (): void => {
  const reveal = assemblyOpeningReveal({ resolved: WALL, width: 1, height: 2.1 });
  assert.equal(reveal.first, 0.01);
  assert.equal(reveal.last, 0.04);
  assert.equal(reveal.inset, 0.05);
  assert.equal(reveal.width, 1 - 2 * 0.05);
  assert.equal(reveal.height, 2.1 - 2 * 0.05);
  assert.equal(reveal.bare, 0.15 - 0.01 - 0.04);
  assert.deepEqual(reveal.layers, ["plaster", "render", "paint"]);
});

void test("refuses an opening the linings close and a non-positive size", (): void => {
  assert.throws(() => assemblyOpeningReveal({ resolved: WALL, width: 0.1, height: 2 }), /lines 0.05 m on each side, which leaves no usable opening in 0.1 x 2 m/);
  assert.throws(() => assemblyOpeningReveal({ resolved: WALL, width: 0, height: 2 }), /opening width/);
});

void test("leaves the opening whole when every layer stops at the jamb", (): void => {
  const reveal = assemblyOpeningReveal({
    resolved: { id: "bare", total: 0.2, layers: [resolved("block", 0.2, false)] } as IAutoMovieResolvedAssembly,
    width: 1.2,
    height: 2.1,
  });
  assert.deepEqual([reveal.width, reveal.height, reveal.inset, reveal.bare], [1.2, 2.1, 0, 0.2]);
  assert.deepEqual(reveal.layers, []);
});

void test("counts a single wrapping layer from the first face only", (): void => {
  const reveal = assemblyOpeningReveal({
    resolved: { id: "liner", total: 0.03, layers: [resolved("liner", 0.03, true)] } as IAutoMovieResolvedAssembly,
    width: 1,
    height: 2,
  });
  assert.deepEqual([reveal.first, reveal.last, reveal.inset, reveal.bare], [0.03, 0, 0.03, 0]);
  assert.deepEqual(reveal.layers, ["liner"]);
});

void test("lines nothing with a wrap buried behind a layer that stops", (): void => {
  const reveal = assemblyOpeningReveal({
    resolved: {
      id: "buried",
      total: 0.25,
      layers: [resolved("block", 0.1, false), resolved("liner", 0.05, true), resolved("brick", 0.1, false)],
    } as IAutoMovieResolvedAssembly,
    width: 1,
    height: 2,
  });
  assert.deepEqual([reveal.width, reveal.height, reveal.inset], [1, 2, 0]);
  assert.deepEqual(reveal.layers, []);
});

void test("refuses a non-positive height", (): void => {
  assert.throws(() => assemblyOpeningReveal({ resolved: WALL, width: 1, height: -2 }), /opening height must be > 0/);
});
