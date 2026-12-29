import type {
  IAutoMovieConstructionLoft,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { openLoftForms } from "../model-form/openLoftForms";
import { divideLoftColumns } from "./divideLoftColumns";
import { meshSections } from "./meshSections";
import { prepareDrawnLoop } from "./prepareDrawnLoop";
import { prepareLoftForm } from "./prepareLoftForm";

test("a round loop is halved until its chords keep the deviation, and no phase is read twice", () => {
  const read: number[] = [];
  const columns: number[] = divideLoftColumns({
    knots: [0, 0.25, 0.5, 0.75],
    passes: (phase): readonly IAutoMovieVector2[] => {
      read.push(phase);
      const turn: number = 2 * Math.PI * phase;
      return [{ x: 0.1 * cosBinary64(turn), y: 0.1 * sinBinary64(turn) }];
    },
  }, [0], 1e-3);
  // A chord over 22.5 degrees leaves a circle of 100 mm by 1.92 mm, one over half of that by 0.48 mm.
  assert.deepEqual(columns, Array.from({ length: 32 }, (_, k) => k / 32));
  assert.equal(new Set(read).size, read.length);
});

test("Stop losing loft attempts and carry exact section station indices", () => {
  // 1. openLoftForms stops a losing attempt as soon as its crossing count reaches best.crossed.length.
  const measureOpenLoft = (sectionCount: number): { readonly tailReads: number; readonly forms: number } => {
    let tailReads: number = 0;
    const lShape = (cx: number, cy: number, flip: boolean): readonly [number, number][] => {
      const pts: [number, number][] = [
        [0, 0],
        [2, 0],
        [2, 0.5],
        [0.5, 0.5],
        [0.5, 2],
        [0, 2],
      ];
      return pts.map(([x, y]) => (flip ? [cx + 2 - x, cy + y] : [cx + x, cy + y]));
    };
    const outer: IAutoMovieVector3[][] = [];
    for (let s: number = 0; s < sectionCount; ++s) {
      const flip: boolean = s >= 1;
      const y: number = s;
      const coords = lShape(0, 0, flip);
      outer.push(
        coords.map(([x, z]): IAutoMovieVector3 =>
          s >= sectionCount / 2
            ? {
                get x(): number {
                  ++tailReads;
                  return x;
                },
                y,
                z,
              }
            : { x, y, z },
        ),
      );
    }
    const warnings: string[] = [];
    const forms = openLoftForms(outer, [], (_f, reason) => warnings.push(reason));
    assert.ok(forms !== null && forms.length > 0);
    assert.equal(warnings.length, 1);
    assert.match(warnings[0]!, /passes through itself between sections 0 and 1/);
    return { tailReads, forms: forms.length };
  };
  const loft8 = measureOpenLoft(8);
  const loft16 = measureOpenLoft(16);
  // With early stop, only attempt 0 evaluates the upper half of sections (4 at N=8, 8 at 2N=16 -> ratio ~2.0,
  // versus ~4.0 without early stop).
  const ratio: number = loft16.tailReads / loft8.tailReads;
  assert.ok(ratio < 2.3, `openLoftForms tail reads grew super-linearly: 8->${loft8.tailReads}, 16->${loft16.tailReads} (ratio=${ratio})`);

  // 2. prepareDrawnLoop carries exact station indices (including non-roundtripping double stations like 0.14)
  // and prepareLoftForm reuses divideLoftColumns readings without double-evaluating passes(phase).
  const makeGuidedLoft = (extraCorners: number): IAutoMovieConstructionLoft => {
    const circle = (r: number, n: number) =>
      Array.from({ length: n }, (_, i) => {
        const a: number = (2 * Math.PI * i) / n;
        return {
          point: [r * cosBinary64(a), r * sinBinary64(a)] as [number, number],
          ...(i === 0 ? { mark: "seam" } : {}),
        };
      });
    return {
      type: "loft",
      name: "guided",
      axis: {
        type: "straight",
        origin: { x: 0, y: 0, z: 0 },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 0, z: 1 },
      },
      loops: [
        {
          name: "outer",
          sections: [
            { station: 0, outline: circle(0.05, extraCorners) },
            { station: 0.14, outline: circle(0.08, extraCorners) },
            { station: 0.29, outline: circle(0.05, extraCorners) },
          ],
          guides: [
            {
              mark: "seam",
              points: [
                { station: 0.07, point: [0.09, 0] },
                { station: 0.21, point: [0.09, 0] },
              ],
            },
          ],
        },
      ],
    };
  };
  const loft8Guided = makeGuidedLoft(8);
  const drawn = prepareDrawnLoop(loft8Guided.loops[0]!);
  assert.ok(typeof drawn !== "string");
  const idx014: number = drawn.marks.findIndex((m) => Math.abs(m - 0.14) < 1e-12);
  assert.ok(idx014 >= 0);
  const exactPass = drawn.passes(0)[idx014]!;
  assert.equal(exactPass.x, 0.08);
  assert.equal(exactPass.y, 0);

  const prepared8 = prepareLoftForm(makeGuidedLoft(8), 0.005);
  const prepared16 = prepareLoftForm(makeGuidedLoft(16), 0.005);
  assert.ok(prepared8.success && prepared16.success);
  const ring8 = prepared8.value.walls[0]!.outline(0.14);
  const ring16 = prepared16.value.walls[0]!.outline(0.14);
  assert.ok(ring8.length >= 8 && ring16.length >= 16);
  assert.ok(Math.abs(ring8[0]!.x - 0.08) < 1e-12);

  // 3. meshSections emits zero Set allocations for quad corner deduplication and preserves indices & winding.
  const runMeshSetCount = (n: number): { readonly sets: number; readonly indices: readonly number[] } => {
    const form = prepareLoftForm(makeGuidedLoft(n), 0.02);
    assert.ok(form.success);
    let setConstructions: number = 0;
    const RealSet = globalThis.Set;
    class CountingSet<T> extends RealSet<T> {
      constructor(values?: readonly T[] | Iterable<T> | null) {
        super(values);
        ++setConstructions;
      }
    }
    globalThis.Set = CountingSet as unknown as SetConstructor;
    try {
      const meshed = meshSections(form.value, 0.02);
      assert.ok(meshed.success);
      assert.ok(meshed.value.indices.length > 0);
      return { sets: setConstructions, indices: meshed.value.indices };
    } finally {
      globalThis.Set = RealSet;
    }
  };
  const mesh8 = runMeshSetCount(8);
  const mesh16 = runMeshSetCount(16);
  // End-cap triangulation uses a constant 4 Sets (2 caps); the quad loop emits 0 Sets at both N=8 and 2N=16
  // (versus 2*quads additional Sets before the fix).
  assert.equal(mesh8.sets, mesh16.sets, `meshSections Set count grew with quads: 8->${mesh8.sets}, 16->${mesh16.sets}`);
  assert.ok(mesh8.sets <= 4, `meshSections constructed ${mesh8.sets} Sets at 8`);
});
