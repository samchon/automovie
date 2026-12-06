import type { IAutoMovieAffordance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { span } from "./span";

/** A sled deck seat. */
const DECK: IAutoMovieAffordance = {
  id: "deck",
  kind: "seat",
  frame: {
    translation: { x: 0, y: 0.2, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  extent: null,
};

test("reads the declared width, else the footprint's spread across the sled", () => {
  assert.equal(span({ ...DECK, width: 0.45, extent: [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }] }), 0.45);
  assert.equal(
    span({
      ...DECK,
      extent: [
        { x: -0.25, y: 0, z: -0.6 },
        { x: 0.125, y: 0, z: 0.6 },
        { x: 0.0625, y: 0, z: 0 },
      ],
    }),
    0.375,
  );
  assert.equal(span(DECK), 0);
  assert.equal(span({ ...DECK, extent: [] }), 0);
});
