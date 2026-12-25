import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createBlockRig } from "../test/trial/createBlockRig";
import { isWeighed } from "./isWeighed";

const BOX: IAutoMovieRig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });

describe("Whether a body weighs something", (): void => {
  test("a stated mass decides, also one of 0 kilograms", (): void => {
    assert.equal(isWeighed({ rig: BOX, mass: 2 }), true);
    assert.equal(isWeighed({ rig: BOX, mass: 0 }), false);
  });

  test("without one its solids do", (): void => {
    assert.equal(isWeighed({ rig: BOX, mass: null }), true);
    assert.equal(isWeighed({ rig: { ...BOX, links: BOX.links.map((link) => ({ ...link, solids: [] })) }, mass: null }), false);
  });
});
