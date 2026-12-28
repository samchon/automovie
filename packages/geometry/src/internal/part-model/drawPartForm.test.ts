import type {
  IAutoMovieModelDrawing,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartAppearanceOptions } from "../../model/IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartInput } from "../../model/IAutoMovieGeometryPartInput";

const leaf = (
  shape: IAutoMoviePartLeaf.Shape,
  drawing?: IAutoMovieModelDrawing["form"],
): IAutoMoviePartLeaf => ({
  type: "leaf",
  element: { shape, weight: { type: "density", kgPerM3: 700 } },
  ports: {},
  ...(drawing === undefined ? {} : { drawing }),
});

const cell: IAutoMoviePartLeaf.Shape = { type: "box", width: 0.2, height: 0.1, depth: 0.3 };
const eased = (inset: number): IAutoMovieModelDrawing["form"] => ({
  type: "bevel", width: 0.2, height: 0.1, depth: 0.3, inset,
});

/** Three equal blocks whose drawing stands by itself, and one whose drawing reads its cell. */
const row = (inset: number, turned: IAutoMoviePartLeaf.Shape): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "first",
  uses: {
    first: { part: leaf(cell, eased(inset)) },
    others: {
      part: leaf(cell, eased(inset)),
      copies: ["a", "b"].map((key, index) => ({ key, frame: { xyz: [1 + index, 0, 0], xyzw: [0, 0, 0, 1] } })),
    },
    cut: { part: leaf({ type: "tube", stations: [{ y: 0, outer: 0.1 }, { y: 0.1, outer: 0.1 }], segments: 6 }, { type: "truncate", share: 0.1 }), copies: [{ key: "a", frame: { xyz: [0, 1, 0], xyzw: [0, 0, 0, 1] } }] },
    wheel: { part: leaf(turned), copies: [{ key: "a", frame: { xyz: [0, 2, 0], xyzw: [0, 0, 0, 1] } }] },
  },
  joins: {},
});

/** Answer each input once and count what is asked and what is built. */
const keep = <Input, Output>(build: (input: Input) => Output) => {
  const kept: Map<string, readonly [Output, Output]> = new Map();
  const counts = { asked: 0, built: 0 };
  return {
    counts,
    kept,
    read: (input: Input): Output => {
      counts.asked += 1;
      const key: string = JSON.stringify(input);
      let found = kept.get(key);
      if (found === undefined) {
        counts.built += 1;
        const value: Output = build(input);
        kept.set(key, (found = [value, structuredClone(value)]));
      }
      return found[0];
    },
  };
};

test("a caller that keeps forms and drawings gets the same model, builds each once and has them unchanged", (): void => {
  const ring: IAutoMoviePartLeaf.Shape = { type: "tube", stations: [{ y: 0, outer: 0.2, inner: 0.1 }, { y: 0.1, outer: 0.2, inner: 0.1 }] };
  // The second case tells a wall that is thicker than its tube and a bevel wider than its block.
  const cases = [
    [0.01, ring, true],
    [0.2, { ...ring, stations: [{ y: 0, outer: 0.1, inner: 0.2 }, { y: 0.1, outer: 0.2, inner: 0.1 }] }, false],
  ] as const;
  for (const [inset, turned, sound] of cases) {
    const input: IAutoMovieGeometryPartInput = { id: "row", detail: "high", root: { part: row(inset, turned) } };
    const forms = keep(AutoMovieGeometryModel.buildForms);
    const drawings = keep<Parameters<NonNullable<IAutoMovieGeometryPartAppearanceOptions["drawingOf"]>>[0],
      ReturnType<typeof AutoMovieGeometryModel.drawForm>>(AutoMovieGeometryModel.drawForm);

    const plain = AutoMovieGeometryModel.assemblePart(input);
    const supplied = AutoMovieGeometryModel.assemblePart({ ...input, formsOf: forms.read });
    assert.equal(plain.success, sound);
    assert.deepEqual(supplied, plain);
    // All five occurrences remain. Each distinct form reaches the supplier once,
    // even when a later declaration repeats the first block in two places.
    assert.deepEqual(forms.counts, { asked: 3, built: 3 });

    assert.ok(plain.value !== null && supplied.value !== null);
    assert.equal(supplied.value.occurrences.length, 5);
    const blockIds = new Set(supplied.value.occurrences.flatMap(
      (occurrence) => occurrence.drawingForm?.type === "bevel" ? occurrence.partIds : [],
    ));
    const blocks = supplied.value.scene.parts.filter(({ id }) => blockIds.has(id));
    assert.equal(blocks.length, 3);
    assert.equal(new Set(blocks.map(({ geometry }) => geometry)).size, 1);
    const drawn = AutoMovieGeometryModel.realizePartAppearance(plain.value);
    const read = AutoMovieGeometryModel.realizePartAppearance(supplied.value, { drawingOf: drawings.read });
    assert.equal(drawn.success, sound);
    assert.deepEqual(read, drawn);
    // Reuse a clean answer. A failed drawing is still asked at each of
    // the three occurrences to retain its independent finding path.
    assert.deepEqual(drawings.counts, { asked: sound ? 1 : 3, built: 1 });

    for (const { kept } of [forms, drawings])
      for (const [value, before] of kept.values()) assert.deepEqual(value, before);
  }
});

test("a space reads the forms that its caller supplies", (): void => {
  const forms = keep(AutoMovieGeometryModel.buildForms);
  const made = AutoMovieGeometryModel.resolvePartSpace({
    space: {
      type: "space",
      id: "room",
      places: [{ name: "block", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: { part: leaf(cell) } }],
    },
    formsOf: forms.read,
  });
  assert.ok(made.success, JSON.stringify(made));
  assert.deepEqual(forms.counts, { asked: 1, built: 1 });
});
