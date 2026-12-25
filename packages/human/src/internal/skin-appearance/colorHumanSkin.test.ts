import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { colorHumanSkin } from "./colorHumanSkin";

/** One vertex of the trunk and one of the mouth, and a globe of 12 mm by its front, its equator and its back. */
const SKIN = { owners: ["trunk", "mouth.sac"], coordinates: [0, 0.5, 0, 1, 0, 0] };
const GLOBE: readonly number[] = [0.012, 0, 0, 0, 0.012, 0, -0.012, 0, 0];

test("the lining of the mouth has the colour of its own material, and the skin that of the skin", (): void => {
  const { materials, skin, lining } = colorHumanSkin(SKIN, []);
  const colorOf = (name: string): readonly number[] => {
    const { r, g, b } = materials.find(({ id }) => id === name)!.baseColor;
    return [r, g, b];
  };
  assert.equal(lining, 1);
  assert.deepEqual(skin!.slice(0, 3), [1, 1, 1]);
  colorOf("human.mucosa").forEach((value, c): void =>
    assert.ok(nclose(skin![3 + c]! * colorOf("human.skin")[c]!, value, 1e-12)));
  // A vertex can only darken what lies under it.
  assert.ok(skin!.every((value) => value > 0 && value <= 1));
  assert.deepEqual(
    [...materials].map(({ id }) => id),
    ["human.skin", "human.eye", "human.enamel", "human.gingiva", "human.tongue", "human.mucosa"],
  );
});

test("a skin without a mouth has no factors", (): void => {
  const { skin, lining } = colorHumanSkin({ owners: ["trunk"], coordinates: [0, 0, 0] }, []);
  assert.deepEqual([skin, lining], [null, 0]);
});

test("a globe with an iris is coloured in front alone, and one without stays white", (): void => {
  const [painted, white] = colorHumanSkin(SKIN, [{ positions: GLOBE, iris: { side: "left" } }, { positions: GLOBE }]).eyes;
  assert.equal(white, null);
  assert.ok(painted!.slice(0, 3).every((value) => value < 1));
  assert.deepEqual(painted!.slice(3), [1, 1, 1, 1, 1, 1]);
});
