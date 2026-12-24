import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { affordanceTravelRange } from "./affordanceTravelRange";

describe("affordanceTravelRange", (): void => {
  test("leaves a joint without end open until it states a travel", (): void => {
    assert.deepEqual(affordanceTravelRange({ endless: true }), { minimum: null, maximum: null });
    assert.deepEqual(affordanceTravelRange({ endless: true, travel: 4, reverse: 1 }), { minimum: -1, maximum: 4 });
    assert.deepEqual(affordanceTravelRange({ endless: true, travel: 4 }), { minimum: 0, maximum: 4 });
  });

  test("any joint goes back as far as it states, and no further where it states nothing", (): void => {
    assert.deepEqual(affordanceTravelRange({ travel: 1.5, reverse: 0.5 }), { minimum: -0.5, maximum: 1.5 });
    assert.deepEqual(affordanceTravelRange({ travel: 720, reverse: 0 }), { minimum: 0, maximum: 720 });
    assert.deepEqual(affordanceTravelRange({ reverse: 15 }), { minimum: -15, maximum: 0 });
    assert.deepEqual(affordanceTravelRange({}), { minimum: 0, maximum: 0 });
  });
});
