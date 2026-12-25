import { nclose } from "@automovie/config";
import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ModelIssues } from "./ModelIssues";
import { modelFills } from "./modelFills";

const room: IAutoMovieModelPart = {
  id: "drink", name: "drink", material: null, attachedBone: null,
  geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.4, depth: 0.1 } },
  transform: { translation: { x: 1, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
};

function scene(density?: number, part: IAutoMovieModelPart = room): Pick<IAutoMovieModel, "parts" | "outputs"> {
  return {
    parts: [part],
    outputs: [{ channel: "filling", factor: 1, to: { type: "fill", part: "drink", share: 0.5, ...(density === undefined ? {} : { density }) } }],
  };
}

describe("What lies in the rooms of a model", (): void => {
  test("weighs a room of 8 litres by the share that is full", (): void => {
    const issues = new ModelIssues();
    const [fill] = modelFills(scene(1000), issues);
    assert.equal(issues.errors.length, 0);
    assert.equal(fill!.share, 0.5);
    assert.deepEqual(fill!.channels, [{ id: "filling", factor: 1 }]);
    assert.equal(fill!.rows[0]!.mass.mass, 0);
    const [half, full] = [fill!.rows[4]!, fill!.rows[8]!];
    assert.equal(half.share, 0.5);
    assert.ok(nclose(half.mass.mass, 4, 1e-9), "half full");
    assert.ok(nclose(half.mass.centerOfMass.x, 1, 1e-9), "beside the origin of the model");
    assert.ok(nclose(half.mass.centerOfMass.y, 0.1, 1e-9), "the middle of the lower half");
    assert.ok(nclose(full.mass.mass, 8, 1e-9), "full");
    assert.ok(nclose(full.mass.centerOfMass.y, 0.2, 1e-9), "the middle of the room");
    // A box of 0.2 x 0.4 x 0.1 m has m (a² + b²) / 12 about each axis.
    const moments = Object.values(full.mass.inertia).sort((a, b) => a - b);
    [8 * (0.04 + 0.01) / 12, 8 * (0.16 + 0.01) / 12, 8 * (0.04 + 0.16) / 12].forEach(
      (value, index) => assert.ok(nclose(moments[index]!, value, 1e-9), `moment ${index}`),
    );
  });

  test("weighs nothing that is only drawn", (): void => {
    assert.deepEqual(modelFills(scene(), new ModelIssues()), []);
  });

  test("tells a room that encloses nothing", (): void => {
    const issues = new ModelIssues();
    const flat: IAutoMovieModelPart = { ...room, geometry: { type: "primitive", shape: { type: "plane", width: 1, depth: 1 } } };
    assert.deepEqual(modelFills(scene(1000, flat), issues), []);
    assert.equal(issues.errors.length, 1);
  });
});
