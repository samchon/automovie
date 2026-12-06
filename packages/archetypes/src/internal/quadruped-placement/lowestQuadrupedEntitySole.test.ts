import type { IAutoMovieGeometry, IAutoMovieModelPart, IAutoMovieQuaternion } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lowestQuadrupedEntitySole } from "./lowestQuadrupedEntitySole";

const END = { x: 1, y: 2, z: 3 };

function bar(geometry: IAutoMovieGeometry, rotation?: IAutoMovieQuaternion): IAutoMovieModelPart {
  return {
    id: "leftForePastern",
    name: null,
    attachedBone: null,
    material: null,
    transform:
      rotation === undefined
        ? null
        : { translation: { x: 0, y: 0, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } },
    geometry,
  };
}

const CYLINDER: IAutoMovieGeometry = { type: "primitive", shape: { type: "cylinder", radius: 0.2, height: 0.3 } };

describe("lowestQuadrupedEntitySole", (): void => {
  test("drops a capsule's end by its cap radius", (): void => {
    const capsule = bar({ type: "primitive", shape: { type: "capsule", radius: 0.1, height: 0.3 } });
    assert.ok(vclose(lowestQuadrupedEntitySole(capsule, END), { x: 1, y: 1.9, z: 3 }, 1e-12));
  });

  test("keeps an upright cylinder's end centre, with or without a transform", (): void => {
    assert.deepEqual(lowestQuadrupedEntitySole(bar(CYLINDER), END), END);
    // A half turn about +Z leaves the axis vertical up to rounding.
    assert.deepEqual(lowestQuadrupedEntitySole(bar(CYLINDER, { x: 0, y: 0, z: 1, w: 0 }), END), END);
  });

  test("moves a tilted cylinder's end to its lowest rim point", (): void => {
    // Lying along X: the rim's lowest point is a whole radius straight down.
    const lying = bar(CYLINDER, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    assert.ok(vclose(lowestQuadrupedEntitySole(lying, END), { x: 1, y: 1.8, z: 3 }, 1e-12));
    // Tilted 45 degrees about X, its axis (0, r, r)/r: down's part across it is (0, -1, 1)/2, so the rim point lies r/sqrt(2) down and forward.
    const tilted = bar(CYLINDER, { x: Math.sin(Math.PI / 8), y: 0, z: 0, w: Math.cos(Math.PI / 8) });
    const h: number = 0.2 * Math.SQRT1_2;
    assert.ok(vclose(lowestQuadrupedEntitySole(tilted, END), { x: 1, y: 2 - h, z: 3 + h }, 1e-12));
  });

  test("keeps the end of any other shape", (): void => {
    const box = bar({ type: "primitive", shape: { type: "box", width: 0.1, height: 0.2, depth: 0.1 } });
    assert.deepEqual(lowestQuadrupedEntitySole(box, END), END);
  });
});
