import type { IAutoMovieHumanHairDesign } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanHairstyles } from "../../hair/AutoMovieHumanHairstyles";
import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanHairLook } from "../hair-catalogue/IHumanHairLook";
import { prepareHumanHairGuides } from "./prepareHumanHairGuides";
import { blendHumanHairGuides } from "./blendHumanHairGuides";
import { settleHumanHairDesign } from "./settleHumanHairDesign";

const { style }: IHumanHairLook = AutoMovieHumanHairstyles.highPonytail;

function settle(edit: Partial<IAutoMovieHumanHairDesign>): {
  readonly design: IAutoMovieHumanHairDesign;
  readonly paths: readonly string[];
} {
  const findings: IHumanAppearanceFinding[] = [];
  const design: IAutoMovieHumanHairDesign = settleHumanHairDesign({ ...style, ...edit }, findings);
  return { design, paths: findings.map(({ path }: IHumanAppearanceFinding): string => path) };
}

test.each(Object.entries(AutoMovieHumanHairstyles))("%s is grown as it is written", (_name: string, look: IHumanHairLook): void => {
  const findings: IHumanAppearanceFinding[] = [];
  assert.deepEqual(settleHumanHairDesign(look.style, findings), look.style);
  assert.deepEqual(findings, []);
});

test("a faulty style is grown at the nearest one that can be, and every fault is named", (): void => {
  const bare: ReturnType<typeof settle> = settle({ locks: [] });
  assert.deepEqual(bare.paths, ["hair.style.locks"]);
  assert.equal(bare.design.locks.length, 1);

  const free: ReturnType<typeof settle> = settle({ ties: [] });
  assert.equal(free.paths.length, style.locks.length);
  assert.ok(free.design.locks.every(({ tie }): boolean => tie === null));

  const twice: ReturnType<typeof settle> = settle({ locks: [style.locks[0]!, style.locks[0]!] });
  assert.deepEqual(twice.paths, ["hair.style.locks[1].name"]);
  assert.equal(twice.design.locks.length, 2);

  const wide: ReturnType<typeof settle> = settle({ loose: 2, hem: { front: 0, back: 1 } });
  assert.deepEqual(wide.paths, ["hair.style.hem.front", "hair.style.loose"]);
  assert.deepEqual([wide.design.loose, wide.design.hem], [1, { front: 0.01, back: 1 }]);

  const rope: ReturnType<typeof settle> = settle({
    locks: [{ ...style.locks[0]!, rope: { strands: 2.5, thickness: 8, pitch: 0 } }],
  });
  assert.deepEqual(rope.design.locks[0]!.rope, { strands: 3, thickness: 8, pitch: 10 });

  const part: ReturnType<typeof settle> = settle({ parts: [{ name: "short", points: [{ bearing: 200, elevation: 0 }] }] });
  assert.deepEqual(part.paths, ["hair.style.parts[0].points[0].bearing", "hair.style.parts[0].points"]);
  assert.deepEqual(part.design.parts, []);

  const row: ReturnType<typeof settle> = settle({ locks: [{ ...style.locks[0]!, path: [], row: true }] });
  assert.deepEqual(row.paths, ["hair.style.locks[0].path"]);
  assert.equal(row.design.locks[0]!.row, false);
});

test("Index hair names and guide arcs and select stable nearest guides", (): void => {
  for (const count of [16, 32]) {
    let reads: number = 0;
    const ties = Array.from({ length: count }, (_, i) => ({
      ...style.ties[0]!, get name(): string { ++reads; return String(i); },
    }));
    const locks = Array.from({ length: count }, (_, i) => ({
      ...style.locks[0]!, name: String(i), tie: String(count - 1), length: (i + 1) / count,
    }));
    assert.deepEqual(settle({ ties, locks }).paths, []);
    assert.ok(reads <= 4 * count, String(reads));
    reads = 0;
    const guides = prepareHumanHairGuides({ ...style, ties, locks }, [], 1);
    assert.equal(reads, count);
    assert.equal(guides[0]!.tie, count - 1);
    const root: Float64Array = guides[0]!.root;
    let roots: number = 0;
    let paths: number = 0;
    const observed = guides.map((guide) => ({
      ...guide, get root(): Float64Array { ++roots; return guide.root; },
      get ways(): Float64Array { ++paths; return guide.ways; },
    }));
    const lead = blendHumanHairGuides(observed, root, [], 0.5);
    // One distance read per guide, then one root per contributing leader.
    assert.ok(roots <= guides.length + 3);
    assert.ok(paths <= 3);
    const first = guides.slice(0, 4);
    assert.deepEqual(lead, blendHumanHairGuides(first, root, [], 0.5));
    const row = { ...first[0]!, row: true };
    assert.equal(blendHumanHairGuides([row, ...guides], root, [], 0), row);
    const duplicate = [...ties, ties[0]!];
    assert.deepEqual(settle({ ties: duplicate, locks }).paths, [`hair.style.ties[${count}].name`]);
    assert.equal(prepareHumanHairGuides({ ...style, ties: duplicate, locks: [{ ...locks[0]!, tie: "0" }] }, [], 1)[0]!.tie, 0);
  }
});

test("opposed guides contribute only a direction to the winning blend", (): void => {
  const first = prepareHumanHairGuides(style, [], 1)[0]!;
  const away = 4 * Math.floor((first.ways.length / 4 - 1) / 4);
  const a = new Float64Array(first.ways.length);
  const b = a.slice();
  a[away] = 1;
  b[away] = -1;
  let rejected: number = 0;
  let paths: number = 0;
  const guide = { ...first, tie: -1, row: false, rope: null, ways: a };
  const opposite = {
    ...guide,
    get ways(): Float64Array { ++paths; return b; },
    get rise(): number { ++rejected; return 0; },
  };
  const lead = blendHumanHairGuides([guide, opposite], first.root, [], 0);
  assert.deepEqual(lead, blendHumanHairGuides([guide], first.root, [], 0));
  assert.equal(rejected, 0);
  assert.ok(paths <= 2);
});
