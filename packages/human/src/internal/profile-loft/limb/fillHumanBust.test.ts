import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { fillHumanBust } from "./fillHumanBust";
import { pointHumanBust } from "./pointHumanBust";
import { tapeHumanSkin } from "./tapeHumanSkin";

const BASE = { place: 2, half: 34.5, fold: 0.24, upper: 0.48 } as const;
const RIBS: IHumanLimbSkin = { middle: () => [0, 0], radius: () => 130 };
const CAGE: Float64Array = new Float64Array(360).fill(130);

test.each([850, 900, 950])("breasts fill a tape of %s", (girth): void => {
  const { mound, full } = fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth }, 0);
  assert.ok(mound.height > 0 && Math.abs(tapeHumanSkin(full) - girth) < 1e-5, `${tapeHumanSkin(full)}`);
  // Where the search begins changes nothing.
  for (const from of [mound.height - 0.5, mound.height + 40])
    assert.ok(Math.abs(fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth }, from).mound.height - mound.height) < 1e-5);
});

test("their points stand as far apart as they were asked for, before the skin between them", (): void => {
  const { full, ahead, slant } = fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth: 900 }, 0);
  assert.ok(Math.abs(2 * pointHumanBust(full) - 130) < 0.2 && Math.abs(slant) < 1e-6, `${2 * pointHumanBust(full)} and ${slant}`);
  assert.ok(ahead > full[90]!, `${ahead} and ${full[90]}`);
});

test("ribs wider than the tape have no breasts", (): void => {
  const { mound, full } = fillHumanBust(RIBS, CAGE, BASE, { width: 110, girth: 800 }, 20);
  assert.equal(mound.height, 0);
  assert.deepEqual(full, CAGE);
});
