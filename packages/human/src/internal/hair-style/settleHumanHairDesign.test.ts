import type { IAutoMovieHumanHairDesign } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanHairstyles } from "../../hair/AutoMovieHumanHairstyles";
import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import type { IHumanHairLook } from "../hair-catalogue/IHumanHairLook";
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
    locks: [{ ...style.locks[0]!, rope: { strands: 2.5, thickness: 8, pitch: NaN } }],
  });
  assert.deepEqual(rope.design.locks[0]!.rope, { strands: 3, thickness: 8, pitch: 10 });

  const part: ReturnType<typeof settle> = settle({ parts: [{ name: "short", points: [{ bearing: 200, elevation: 0 }] }] });
  assert.deepEqual(part.paths, ["hair.style.parts[0].points[0].bearing", "hair.style.parts[0].points"]);
  assert.deepEqual(part.design.parts, []);

  const row: ReturnType<typeof settle> = settle({ locks: [{ ...style.locks[0]!, path: [], row: true }] });
  assert.deepEqual(row.paths, ["hair.style.locks[0].path"]);
  assert.equal(row.design.locks[0]!.row, false);
});
