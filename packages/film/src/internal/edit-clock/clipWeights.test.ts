import type { IAutoMovieSequenceClipKey } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clipWeights } from "./clipWeights";

test("keys in order stay themselves, and of others the later ones count with the nearest weight", (): void => {
  const good: readonly IAutoMovieSequenceClipKey[] = [{ at: 0, weight: 0 }, { at: 0.5, weight: 1 }];
  assert.equal(clipWeights(good), good);
  assert.deepEqual(clipWeights([{ at: 0, weight: -1 }, { at: 0, weight: 0.5 }, { at: 1, weight: 3 }, { at: 0.5, weight: 0 }]),
    [{ at: 0, weight: 0 }, { at: 1, weight: 1 }]);
  assert.equal(clipWeights([]), null);
  assert.equal(clipWeights([{ at: -1, weight: 1 }]), null);
});