import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClipLink } from "./IClipLink";
import type { IClipSpot } from "./IClipSpot";
import { listTouchLinks } from "./listTouchLinks";

describe("The links of a recording that a touch needs", (): void => {
  const STILL = { x: 0, y: 0, z: 0, w: 1 };
  // A root with a leg of two links and an arm of one.
  const links: readonly IClipLink[] = [-1, 0, 1, 0].map((parent, index) => ({
    id: `${index}`,
    parent,
    used: true,
    rest: { translation: { x: 0, y: 0, z: 0 }, rotation: STILL, scale: { x: 1, y: 1, z: 1 } },
    compare: STILL,
    translation: null,
    rotation: null,
    scale: null,
  }));
  const on = (link: number): IClipSpot => ({ link, at: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } });
  const used = (point: number, support: number): readonly boolean[] =>
    listTouchLinks(links, { point: on(point), support: on(support) }).map((link) => link.used);

  test("those that carry the point are read, and the others keep their numbers unread", (): void => {
    assert.deepEqual(used(2, -1), [true, true, true, false]);
  });

  test("a support on the body is read with all that carries it", (): void => {
    assert.deepEqual(used(1, 3), [true, true, false, true]);
  });
});
