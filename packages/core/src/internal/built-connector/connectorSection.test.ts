import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltConnector } from "@automovie/interface";


import { connectorSection } from "./connectorSection";

const TAPERED = {
  id: "ramp",
  sections: [
    { at: 0, width: 1, clearHeight: 2 },
    { at: 0.5, width: 2, clearHeight: 3 },
    { at: 1, width: 2, clearHeight: 2 },
  ],
} as unknown as IAutoMovieBuiltConnector;

void test("interpolates linearly between the bracketing sections", (): void => {
  assert.deepEqual(connectorSection(TAPERED, 0.25), { width: 1.5, clearHeight: 2.5 });
  assert.deepEqual(connectorSection(TAPERED, 0.5), { width: 2, clearHeight: 3 });
  assert.deepEqual(connectorSection(TAPERED, 1), { width: 2, clearHeight: 2 });
});

void test("falls back to the uniform section, or null without one", (): void => {
  assert.deepEqual(connectorSection({ id: "stair", width: 1.4, clearHeight: 2.2 } as IAutoMovieBuiltConnector, 0.7), {
    width: 1.4,
    clearHeight: 2.2,
  });
  assert.equal(connectorSection({ id: "stair", width: 1.4 } as IAutoMovieBuiltConnector, 0.7), null);
});
