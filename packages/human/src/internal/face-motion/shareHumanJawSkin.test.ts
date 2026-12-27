import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanFaceSheet } from "../test/skin-rig/createHumanFaceSheet";
import { shareHumanJawSkin } from "./shareHumanJawSkin";

const STRIDE: number = 8;

describe("shareHumanJawSkin", (): void => {
  /** The shares of the head, the jaw and the neck after the law, when the neck holds `neck` of all. */
  function share(neck: number): {
    sheet: ReturnType<typeof createHumanFaceSheet>;
    of: (joint: "head" | "jaw" | "neck", v: number) => number;
  } {
    const sheet: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet();
    const palette: ("head" | "jaw" | "neck")[] = ["head", "jaw", "neck"];
    const count: number = sheet.region.vertices.length;
    const boneIndices: number[] = new Array<number>(STRIDE * count).fill(0);
    const weights: number[] = new Array<number>(STRIDE * count).fill(0);
    for (let v: number = 0; v < count; ++v) {
      weights[STRIDE * v] = 1 - neck;
      boneIndices[STRIDE * v + 1] = 2;
      weights[STRIDE * v + 1] = neck;
    }
    shareHumanJawSkin(
      { ...sheet.region, head: new Float64Array(count).fill(1 - neck) },
      { positions: sheet.positions, palette, boneIndices, weights },
      sheet.stations,
    );
    return {
      sheet,
      of: (joint: "head" | "jaw" | "neck", v: number): number => {
        let sum: number = 0;
        for (let k: number = STRIDE * v; k < STRIDE * (v + 1); ++k)
          if (boneIndices[k] === palette.indexOf(joint)) sum += weights[k]!;
        return sum;
      },
    };
  }

  const still = share(0);

  test("keeps the skull's skin still and gives the chin and the lower lip to the jaw", (): void => {
    const { sheet: { find }, of } = still;
    assert.equal(of("jaw", find(1590, 0)), 0);
    assert.ok(of("jaw", find(1508, 0, 1)) < 1e-9);
    assert.ok(of("jaw", find(1508, 0, -1)) > 1 - 1e-9);
    assert.ok(of("jaw", find(1450, 0)) > 0.9);
  });

  test("joins both lips at the corner of the mouth", (): void => {
    const { sheet: { find }, of } = still;
    const corner: number = of("jaw", find(1508, 26));
    assert.ok(corner > 0.1 && corner < 0.9);
    assert.ok(Math.abs(of("jaw", find(1508, 24, 1)) - of("jaw", find(1508, 24, -1))) < 0.05);
  });

  test("reaches a row whose slots are all taken", (): void => {
    const sheet: ReturnType<typeof createHumanFaceSheet> = createHumanFaceSheet();
    const count: number = sheet.region.vertices.length;
    const others: string[] = Array.from({ length: STRIDE - 1 }, (_, k: number): string => `other${k}`);
    const boneIndices: number[] = Array.from({ length: STRIDE * count }, (_, i: number): number => i % STRIDE === 0 ? 0 : i % STRIDE + 1);
    const weights: number[] = Array.from({ length: STRIDE * count }, (_, i: number): number => i % STRIDE === 0 ? 1 - 0.001 * (STRIDE - 1) : 0.001);
    shareHumanJawSkin(
      { ...sheet.region, head: new Float64Array(count).fill(1 - 0.001 * (STRIDE - 1)) },
      { positions: sheet.positions, palette: ["head", "jaw", ...others], boneIndices, weights },
      sheet.stations,
    );
    const row: number = STRIDE * sheet.find(1508, 0, -1);
    assert.equal(boneIndices[row], 1);
    assert.ok(Math.abs(weights[row]! - 0.993) < 1e-9);
    assert.ok(Math.abs(weights.slice(row, row + STRIDE).reduce((a, b) => a + b) - 1) < 1e-12);
  });

  test("divides only what the head held", (): void => {
    const { sheet: { region, find }, of } = share(0.5);
    for (const v of region.vertices) {
      assert.equal(of("neck", v), 0.5);
      assert.ok(Math.abs(of("head", v) + of("jaw", v) - 0.5) < 1e-12);
    }
    assert.ok(Math.abs(of("jaw", find(1508, 0, -1)) - 0.5) < 1e-9);
  });
});
