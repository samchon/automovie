import { nclose } from "@automovie/config";
import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";
import { orderHumanHairGuides } from "./orderHumanHairGuides";
import { prepareHumanScalpHair } from "./prepareHumanScalpHair";
import { readHumanHairDetail } from "./readHumanHairDetail";
import { widenHumanHair } from "./widenHumanHair";

test("detail falls linearly between its two distances and holds outside them", (): void => {
  assert.deepEqual(readHumanHairDetail(0), { density: 1, width: 1 });
  assert.deepEqual(readHumanHairDetail(1), { density: 1, width: 1 });
  assert.deepEqual(readHumanHairDetail(3), { density: 0.75, width: 1.5 });
  assert.deepEqual(readHumanHairDetail(5), { density: 0.5, width: 2 });
  assert.deepEqual(readHumanHairDetail(Infinity), { density: 0.5, width: 2 });
  for (const distance of [-1, NaN])
    assert.throws((): unknown => readHumanHairDetail(distance), RangeError);
});

test("every leading share of the shuffled guides covers crown and hairline alike", (): void => {
  const count: number = 1601;
  const order: number[] = Array.from(orderHumanHairGuides(count));
  assert.deepEqual(Array.from(orderHumanHairGuides(count)), order);
  assert.deepEqual([...order].sort((a: number, b: number): number => a - b),
    Array.from({ length: count }, (_: unknown, i: number): number => i));
  function outer(guides: readonly number[]): number {
    return guides.filter((guide: number): boolean => guide >= count / 2).length / guides.length;
  }
  // Sites run from the crown outward. Drawn without replacement, half of the
  // guides hold an outer share with standard deviation 0.0125. Allow four.
  assert.ok(Math.abs(outer(order.slice(0, 800)) - 0.5) < 0.05);
  // Without the shuffle the same share leaves the whole outer half bare.
  assert.equal(outer(Array.from({ length: 800 }, (_: unknown, i: number): number => i)), 0);
});

test("widening doubles a guide's width about a centre line that does not move", (): void => {
  const mesh: Record<"cards" | "direct", IAutoMovieMesh> = { cards: card("cards"), direct: card("direct") };
  const { positions: plain }: IAutoMovieMesh = mesh.cards;
  for (const representation of ["cards", "direct"] as const) {
    const { positions, uvs }: IAutoMovieMesh = mesh[representation];
    const delta: Float32Array = widenHumanHair(mesh[representation]);
    const corners: number = representation === "cards" ? 4 : 36;
    for (let i: number = 0; i < positions.length / 3; ++i) {
      const origin: number = 12 * Math.floor(i / corners);
      for (let k: number = 0; k < 3; ++k) {
        const across: number = plain[origin + 3 + k]! - plain[origin + k]!;
        // A float32 displacement of millimetres rounds below a nanometre.
        assert.ok(nclose(delta[3 * i + k]!, (uvs![2 * i]! - 0.5) * across, 1e-9));
      }
    }
  }
});

function card(representation: "cards" | "direct"): IAutoMovieMesh {
  return prepareHumanScalpHair({
    generation: {},
    sample(azimuth: number, fraction: number): IHumanScalpSample {
      const [c, s]: [number, number] = [Math.cos(fraction * Math.PI / 2), Math.sin(fraction * Math.PI / 2)];
      const [x, z]: [number, number] = [Math.cos(azimuth), Math.sin(azimuth)];
      return {
        position: [0.1 * c * x, 0.1 * s, 0.1 * c * z], normal: [c * x, s, c * z], tangent: [-s * x, c, -s * z],
      };
    },
  }, { style: "crop", length: 18, curl: "I", hairline: "round", color: "brown" }, {
    rings: 2, sectors: 8, width: 0.012, rise: 0.4,
  })!.create(representation);
}
