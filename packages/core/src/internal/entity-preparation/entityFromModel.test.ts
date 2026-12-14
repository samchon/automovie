import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieModel } from "@automovie/interface";

import { entityFromModel } from "./entityFromModel";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("entityFromModel", (): void => {
  test("synthesizes a prop entity with crank-levelled pedal coupling, carried part bodies, and slots", (): void => {
    const bicycle: IAutoMovieModel = {
      id: "bike",
      name: "Bike",
      origin: "generated",
      skeleton: null,
      materials: [],
      parts: [
        { id: "frame", name: null, geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } }, material: null, attachedBone: null, transform: null },
        { id: "crank-arm", name: null, geometry: { type: "primitive", shape: { type: "box", width: 0.2, height: 0.05, depth: 0.05 } }, material: null, attachedBone: null, transform: null },
        { id: "pedal-plate", name: null, geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.02, depth: 0.1 } }, material: null, attachedBone: null, transform: null },
      ],
      affordances: [
        {
          id: "crank",
          kind: "crank",
          frame: { translation: { x: 0, y: 0.3, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
          parts: ["crank-arm"],
        } as IAutoMovieAffordance,
        {
          id: "pedal",
          kind: "pedal",
          rides: "crank",
          frame: { translation: { x: 0.17, y: 0.3, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
          travel: 0.01,
          parts: ["pedal-plate"],
        } as IAutoMovieAffordance,
      ],
      asset: null,
      body: null,
    };

    const entity = entityFromModel(bicycle);
    assert.equal(entity.id, "bike");
    assert.equal(entity.profile, null);
    assert.deepEqual(
      entity.rig.bones.map((b) => b.bone),
      ["root", "crank", "pedal#level", "pedal"],
    );
    // Root body keeps only uncarried root parts ("frame").
    assert.deepEqual(entity.bodies[0]!.parts, ["frame"]);
    assert.equal(entity.slots.length, 2);
  });
});
