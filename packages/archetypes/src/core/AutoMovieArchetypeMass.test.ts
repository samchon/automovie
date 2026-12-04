import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame as Frame, AutoMovieArchetypeMass as Mass } from "../index";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const properties: Mass.IProperties = {
  mass: 2,
  centerOfMass: ORIGIN,
  inertia: { xx: 2, yy: 3, zz: 4, xy: 0, xz: 0, yz: 0 },
};
const block: IAutoMovieModelPart = part("block", { type: "box", width: 1, height: 1, depth: 1 }, 0);
const slab: IAutoMovieModelPart = part("slab", { type: "box", width: 1, height: 1, depth: 2 }, 2);
const plane: IAutoMovieModelPart = part("plane", { type: "plane", width: 4, depth: 4 }, 0);

describe("Mass properties", (): void => {
  test("normalize the axis direction and apply the parallel-axis term", (): void => {
    for (const z of [1, 5])
      assert.equal(Mass.about(properties, ORIGIN, { x: 0, y: 0, z }), 4);
    assert.equal(Mass.about(properties, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), 5);
    assert.throws(() => Mass.about(properties, ORIGIN, ORIGIN));
  });

  test("allocate by volume, density or explicit share and use that distribution for the centre", (): void => {
    for (const [parts, densities, shares, masses, center] of [
      [[block, slab], {}, {}, { block: 1, slab: 2 }, 4 / 3],
      [[block, slab], { slab: 0.5 }, {}, { block: 1.5, slab: 1.5 }, 1],
      [[block, slab], {}, { block: 3, slab: 1 }, { block: 2.25, slab: 0.75 }, 0.5],
      [[block, slab, plane], {}, {}, { block: 1, slab: 2, plane: 0 }, 4 / 3],
    ] as const) {
      const actual: Record<string, number> = Mass.parts(parts, 3, densities, shares);
      assert.deepEqual(Object.keys(actual).sort(), Object.keys(masses).sort());
      for (const [id, expected] of Object.entries(masses))
        assert.ok(Math.abs(actual[id]! - expected!) <= 1e-12, id);
      const at: IAutoMovieVector3 = Mass.of(parts, 3, densities, shares).centerOfMass;
      assert.ok(Math.hypot(at.x - center, at.y - 0.5, at.z) <= 1e-12);
    }
  });

  test("allocate zero to massless inventory and require a solid or share for a positive-mass body", (): void => {
    assert.deepEqual(Mass.parts([plane], 3), { plane: 0 });
    assert.deepEqual(Mass.parts([], 3), {});
    assert.throws(() => Mass.of([plane], 3), /positive solid volume or mass share/u);
    assert.throws(() => Mass.parts([block], 3, {}, { block: 0 }), /positive solid volume or mass share/u);
    assert.throws(() => Mass.parts([plane], 0), /positive total mass/u);
  });
});

function part(id: string, shape: IAutoMoviePrimitiveShape, x: number): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: Frame.upright({ x, y: shape.type === "plane" ? 0 : 0.5, z: 0 }),
  };
}
