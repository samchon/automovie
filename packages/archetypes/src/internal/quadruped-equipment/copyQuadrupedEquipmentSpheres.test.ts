import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { copyQuadrupedEquipmentSpheres } from "./copyQuadrupedEquipmentSpheres";

describe("copyQuadrupedEquipmentSpheres", (): void => {
  test("returns records independent of the producer's spheres", (): void => {
    const centre = { x: 0.1, y: 1.2, z: -0.3 };
    const source: AutoMovieArchetypeQuadrupedEquipment.ISphere[] = [
      { id: "hump", radius: 0.25, centre },
    ];
    const copy: AutoMovieArchetypeQuadrupedEquipment.ISphere[] =
      copyQuadrupedEquipmentSpheres(source);
    centre.y = 9;
    assert.deepEqual(copy, [
      { id: "hump", radius: 0.25, centre: { x: 0.1, y: 1.2, z: -0.3 } },
    ]);
    assert.notEqual(copy[0], source[0]);
  });

  test("refuses a zero or negative radius", (): void => {
    for (const radius of [0, -0.1])
      assert.throws(
        () =>
          copyQuadrupedEquipmentSpheres([
            { id: "s", radius, centre: { x: 0, y: 0, z: 0 } },
          ]),
        RangeError,
      );
  });
});
