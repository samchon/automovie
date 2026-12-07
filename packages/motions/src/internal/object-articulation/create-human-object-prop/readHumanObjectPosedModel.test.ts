import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";


import { readHumanObjectPosedModel } from "./readHumanObjectPosedModel";

describe("readHumanObjectPosedModel", () => {
  test("extracts affordances, optional shapes, and bound span method from a posed model", () => {
    const empty = readHumanObjectPosedModel({});
    assert.deepEqual(empty.affordances, []);
    assert.equal("shapes" in empty, false);
    assert.equal("span" in empty, false);

    const box: IAutoMoviePhysicalShape = {
      id: "lid",
      material: "wood",
      kind: "box",
      halfExtents: { x: 0.2, y: 0.02, z: 0.2 },
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const model = {
      prefix: 0.5,
      affordances: [],
      shapes: () => [box],
      span(this: { prefix: number }, _id: string) {
        return {
          from: { x: -this.prefix, y: 0, z: 0 },
          to: { x: this.prefix, y: 0, z: 0 },
        };
      },
    };

    const posed = readHumanObjectPosedModel(model);
    assert.equal(posed.shapes?.length, 1);
    assert.deepEqual(posed.span!("wire"), {
      from: { x: -0.5, y: 0, z: 0 },
      to: { x: 0.5, y: 0, z: 0 },
    });
  });
});
