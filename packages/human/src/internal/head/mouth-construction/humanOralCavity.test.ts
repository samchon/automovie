import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";

const { teeth, tongue, cavity, palate, pharynx }: IAutoMovieHumanOralAnatomy =
  createHumanSkinTubeFace().mouth;

test("the cavity encloses the upper crowns beside it and the resting tongue", (): void => {
  for (const { neck, out, crown, name } of teeth.filter((t) => t.jaw === "upper" && t.side === "right")) {
    const section = cavity.find(({ x }) => x === neck[0]);
    if (section) assert.ok(section.width > neck[2] + (out[2] * crown.depth) / 2, name);
  }
  for (const { y, up, down } of cavity) {
    assert.ok(y - down < tongue.floor);
    assert.ok(up > 0 && down > 0);
  }
});

test("the roof is highest at the molars, clears the dorsum and falls to the pharynx", (): void => {
  const roofs: number[] = cavity.map(({ y, up }) => y + up);
  const [back, front] = [roofs.at(-1)!, roofs[0]!];
  assert.ok(palate[1] > tongue.dorsum);
  assert.ok(Math.abs(Math.max(...roofs) - palate[1]) < 1e-9);
  assert.ok(front < palate[1] && back > tongue.dorsum && back <= palate[1]);
  // The sections run from the front to the root of the tongue, and the pharynx opens behind it.
  for (let i = 1; i < cavity.length; ++i) assert.ok(cavity[i]!.x < cavity[i - 1]!.x);
  assert.ok(pharynx[0] < tongue.back);
});
