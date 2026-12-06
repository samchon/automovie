import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { aboveQuadrupedEquipmentSpheres } from "./aboveQuadrupedEquipmentSpheres";

/** The next float above a positive finite value. */
function nextUp(value: number): number {
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  view.setBigUint64(0, view.getBigUint64(0) + 1n);
  return view.getFloat64(0);
}

function sphere(
  y: number,
  radius: number,
  x: number = 0,
  z: number = 0,
): AutoMovieArchetypeQuadrupedEquipment.ISphere {
  return { id: "s", radius, centre: { x, y, z } };
}

describe("aboveQuadrupedEquipmentSpheres", (): void => {
  test("keeps the minimum without spheres or when none meets the footprint", (): void => {
    assert.equal(aboveQuadrupedEquipmentSpheres([], 1.1, 0.3, 0, 0.02, 0.01), 1.1);
    // The sphere's reach 0.2 + 0.02 + 0.01 ends short of the plane z = 1.
    assert.equal(
      aboveQuadrupedEquipmentSpheres([sphere(2, 0.2, 0, 0)], 1.1, 0.3, 1, 0.02, 0.01),
      1.1,
    );
    // Exactly at the reach counts as clear: |dz| = 0.5 = 0.25 + 0.25 + 0.
    assert.equal(
      aboveQuadrupedEquipmentSpheres([sphere(2, 0.25, 0, 0.5)], 1.1, 0.3, 0, 0.25, 0),
      1.1,
    );
  });

  test("rounds each partial sum of a met sphere's top outward by one float", (): void => {
    const expected: number = nextUp(nextUp(nextUp(1 + 0.2) + 0.01) + 0.05);
    const height: number = aboveQuadrupedEquipmentSpheres(
      [sphere(1, 0.2, 0.35)],
      0.5,
      0.3,
      0,
      0.01,
      0.05,
    );
    assert.equal(height, expected);
    assert.ok(height > 1 + 0.2 + 0.01 + 0.05);
  });

  test("takes the highest of several met spheres and never lowers the minimum", (): void => {
    const height: number = aboveQuadrupedEquipmentSpheres(
      [sphere(1, 0.2), sphere(1.4, 0.1)],
      0.5,
      0.3,
      0,
      0.01,
      0,
    );
    assert.equal(height, nextUp(nextUp(nextUp(1.4 + 0.1) + 0.01) + 0));
    assert.equal(
      aboveQuadrupedEquipmentSpheres([sphere(0, 0.1)], 3, 0.3, 0, 0.01, 0),
      3,
    );
  });

  test("steps a zero partial sum to the least positive float, then on by one float per addend", (): void => {
    assert.equal(
      aboveQuadrupedEquipmentSpheres([sphere(-0.2, 0.2)], -1, 0.3, 0, 0, 0),
      nextUp(nextUp(Number.MIN_VALUE)),
    );
  });

  test("keeps an overflowed top at Infinity", (): void => {
    assert.equal(
      aboveQuadrupedEquipmentSpheres(
        [sphere(Number.MAX_VALUE, Number.MAX_VALUE)],
        1,
        0.3,
        0,
        0.01,
        0,
      ),
      Infinity,
    );
  });
});
