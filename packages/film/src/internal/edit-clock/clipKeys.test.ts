import type { IAutoMovieSequenceClipKey } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clipKeys } from "./clipKeys";

test("keys in order stay themselves, and of others the later ones count with the nearest weight", (): void => {
  const good: readonly IAutoMovieSequenceClipKey[] = [{ at: 0, weight: 0 },
    { at: 0.5, weight: 1, place: { left: 0, top: 0, right: 0.5, bottom: 1 }, matte: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }] }];
  assert.equal(clipKeys(good), good);
  assert.deepEqual(clipKeys([{ at: 0, weight: -1 }, { at: 0, weight: 0.5 }, { at: 1, weight: 3 }, { at: 0.5, weight: 0 }]),
    [{ at: 0, weight: 0 }, { at: 1, weight: 1 }]);
  assert.equal(clipKeys([]), null);
  assert.equal(clipKeys([{ at: -1, weight: 1 }]), null);
});

test("a window is cut at the edge of the picture, and one without an area is the whole picture", (): void => {
  assert.deepEqual(clipKeys([
    { at: 0, weight: 1, crop: { left: -1, top: 0, right: 0.5, bottom: 2 }, place: { left: 0.5, top: 0, right: 0.5, bottom: 1 } },
    { at: 1, weight: 1, matte: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
    { at: 2, weight: 1, matte: [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 3 }] },
  ]), [
    { at: 0, weight: 1, crop: { left: 0, top: 0, right: 0.5, bottom: 1 } },
    { at: 1, weight: 1 },
    { at: 2, weight: 1, matte: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }] },
  ]);
});
