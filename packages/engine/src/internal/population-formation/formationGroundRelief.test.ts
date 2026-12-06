import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formationGroundRelief } from "./formationGroundRelief";

// A 20 m square rising half a metre per metre along +X.
const RAMP: IAutoMovieWorldSurface = {
  id: "ramp",
  polygon: [
    { x: -10, z: -10 },
    { x: 10, z: -10 },
    { x: 10, z: 10 },
    { x: -10, z: 10 },
  ],
  height: { kind: "plane", originHeight: 1, slopeX: 0.5, slopeZ: 0 },
  walkable: true,
};

describe("formationGroundRelief", () => {
  const formation = { anchor: { x: 2, y: 7, z: 0 }, ground: [RAMP] };

  test("measures the ground under a point against the ground under the anchor", () => {
    assert.equal(formationGroundRelief(formation, { x: 6, z: 3 }), 2);
    assert.equal(formationGroundRelief(formation, { x: -2, z: 0 }), -2);
    assert.equal(formationGroundRelief(formation, { x: 2, z: 9 }), 0);
  });

  test("reads flat ground off every surface or without any", () => {
    assert.equal(formationGroundRelief(formation, { x: 20, z: 0 }), 0);
    assert.equal(formationGroundRelief({ ...formation, anchor: { x: 30, y: 0, z: 0 } }, { x: 6, z: 0 }), 0);
    assert.equal(formationGroundRelief({ anchor: formation.anchor }, { x: 6, z: 0 }), 0);
    assert.equal(formationGroundRelief({ anchor: formation.anchor, ground: [] }, { x: 6, z: 0 }), 0);
  });
});
