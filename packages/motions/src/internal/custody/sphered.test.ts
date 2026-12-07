import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

import { sphered } from "./sphered";

const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

const SPHERE: IAutoMoviePhysicalShapeSphere = {
  id: "ball",
  kind: "sphere",
  material: "rubber",
  radius: 0.12,
  transform: { position: { x: 0, y: 0.12, z: 0 }, rotation: ID },
};

describe("sphered", () => {
  test("extracts radius and centre, adding zero tangentialFriction only when restitution is set without friction", () => {
    const base: IAutoMovieMotionHumanProp = {
      subject: "ball",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances: [],
      shapes: [SPHERE],
    };

    assert.deepEqual(sphered(base), {
      radius: 0.12,
      centre: { x: 0, y: 0.12, z: 0 },
    });

    assert.deepEqual(
      sphered({ ...base, body: { mass: 0.5, centerOfMass: null, restitution: 0.7 } }),
      {
        radius: 0.12,
        centre: { x: 0, y: 0.12, z: 0 },
        tangentialFriction: 0,
      },
    );

    assert.deepEqual(
      sphered({
        ...base,
        body: { mass: 0.5, centerOfMass: null, restitution: 0.7, friction: 0.3 },
      }),
      {
        radius: 0.12,
        centre: { x: 0, y: 0.12, z: 0 },
      },
    );

    assert.equal(sphered({ ...base, shapes: [] }), undefined);
  });
});
