import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createBlockRig } from "../test/trial/createBlockRig";
import { massOfRig } from "./massOfRig";

const BOX: IAutoMovieRig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });

describe("The mass of a body", (): void => {
  test("a stated whole counts, with the loose parts that no link has", (): void => {
    assert.equal(massOfRig({ rig: BOX, mass: 5 }), 5);
  });

  test("without a whole the masses of the links add up", (): void => {
    const links: IAutoMovieRig["links"] = [...BOX.links, { ...BOX.links[0]!, id: "other" }];
    assert.equal(massOfRig({ rig: { ...BOX, links }, mass: null }), 4);
  });
});
