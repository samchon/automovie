import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ofQuadrupedCorner } from "./ofQuadrupedCorner";

// Level ground to x = 5, a 45-degree bank up to x = 10, and a level top.
const GROUND: AutoMovieArchetypeQuadrupedFooting.IPlane = {
  id: "ground",
  origin: { x: 0, y: 0, z: 0 },
  x: [0, 5],
  z: [-1, 1],
  slope: { x: 0, z: 0 },
};
const BANK: AutoMovieArchetypeQuadrupedFooting.IPlane = {
  id: "bank",
  origin: { x: 5, y: 0, z: 0 },
  x: [5, 10],
  z: [-1, 1],
  slope: { x: 1, z: 0 },
};
const TOP: AutoMovieArchetypeQuadrupedFooting.IPlane = {
  id: "top",
  origin: { x: 10, y: 5, z: 0 },
  x: [10, 15],
  z: [-1, 1],
  slope: { x: 0, z: 0 },
};

describe("ofQuadrupedCorner", (): void => {
  const clear = ofQuadrupedCorner({ planes: [GROUND, BANK, TOP] });

  test("keeps every foothold on level ground without footing", (): void => {
    const point = { x: 4.9, y: 0, z: 0 };
    assert.equal(ofQuadrupedCorner(undefined)(point, 0.5), point);
  });

  test("moves a landing below a concave edge back along its own plane", (): void => {
    // On the ground, 0.2 m short of the bank's foot.
    assert.deepEqual(clear({ x: 4.8, y: 0, z: 0.25 }, 0.5), { x: 4.5, y: 0, z: 0.25 });
  });

  test("moves a landing on the rising face up and away from the edge", (): void => {
    // On the bank 0.2 m above its foot: cleared to 0.5 m, climbing the slope.
    assert.deepEqual(clear({ x: 5.25, y: 0.25, z: 0 }, 0.5), { x: 5.5, y: 0.5, z: 0 });
  });

  test("keeps a landing beyond reach or by a convex edge", (): void => {
    const far = { x: 4, y: 0, z: 0 };
    assert.deepEqual(clear(far, 0.5), far);
    // The top of the bank: the gentler plane is the upper one.
    const brink = { x: 9.75, y: 4.75, z: 0 };
    assert.deepEqual(clear(brink, 0.5), brink);
  });

  test("keeps a landing off every plane, or beside the edge's span", (): void => {
    const off = { x: 20, y: 0, z: 0 };
    assert.equal(clear(off, 0.5), off);
    const narrow = ofQuadrupedCorner({ planes: [GROUND, { ...BANK, z: [0.5, 1] }] });
    const beside = { x: 4.8, y: 0, z: 0 };
    assert.deepEqual(narrow(beside, 0.5), beside);
  });
});
