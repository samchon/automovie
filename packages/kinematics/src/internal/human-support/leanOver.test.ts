import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { leanOver } from "./leanOver";

const RADIANS: number = Math.PI / 180;
// The root is found to 1e-12 radians.
const FINE: number = 1e-9;

test("one rigid trunk leans by the angle whose sine brings it there, and mirrored backward", () => {
  const trunk = { share: 1, up: 0.5, ahead: 0 };
  assert.ok(nclose(leanOver([trunk], 0.25), 30, FINE));
  assert.ok(nclose(leanOver([trunk], -0.25), -30, FINE));
  assert.equal(leanOver([trunk], 0), 0);
  // A trunk that starts 30 degrees ahead needs only the rest.
  assert.ok(nclose(leanOver([{ share: 1, up: 0.5 * Math.cos(30 * RADIANS), ahead: 0.25 }], 0.5 * Math.sin(50 * RADIANS)), 20, FINE));
});

test("a trunk that bends leans further than a rigid one, until each part's share adds up to the place", () => {
  const parts = [{ share: 0.64, up: 0.25, ahead: 0 }, { share: 0.92, up: 0.1, ahead: 0.02 }, { share: 1, up: 0.05, ahead: 0 }];
  const placed = (lean: number): number => parts.reduce((sum, { share, up, ahead }) =>
    sum + up * Math.sin(share * lean * RADIANS) + ahead * Math.cos(share * lean * RADIANS), 0);
  for (const lean of [-40, -5, 5, 40, 80]) assert.ok(nclose(leanOver(parts, placed(lean)), lean, FINE), `${lean}`);
  assert.ok(leanOver(parts, 0.2) > leanOver(parts.map((part) => ({ ...part, share: 1 })), 0.2));
});

test("a place out of reach leans the trunk until its first part lies level", () => {
  assert.ok(nclose(leanOver([{ share: 1, up: 0.5, ahead: 0 }], 2), 90, FINE));
  assert.ok(nclose(leanOver([{ share: 0.64, up: 0.5, ahead: 0 }, { share: 1, up: 0.1, ahead: 0 }], 2), 90, FINE));
  assert.ok(nclose(leanOver([{ share: 1, up: 0.5, ahead: 0 }], -2), -90, FINE));
});
