import type { IAutoMovieJointAxes, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareComposeJointFactors } from "./prepareComposeJointFactors";
import { rotateJointAxisInto } from "./rotateJointAxisInto";

const S: number = Math.SQRT1_2;
// Quarter turns about +x, +y and +z.
const QX: IAutoMovieQuaternion = { x: S, y: 0, z: 0, w: S };
const QY: IAutoMovieQuaternion = { x: 0, y: S, z: 0, w: S };
const QZ: IAutoMovieQuaternion = { x: 0, y: 0, z: S, w: S };
const AXES: Pick<IAutoMovieJointAxes, "flexion" | "abduction" | "twist"> = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function image(q: IAutoMovieQuaternion, v: IAutoMovieVector3): number[] {
  const out: Float64Array = new Float64Array(3);
  rotateJointAxisInto(q, v, out, 0);
  return Array.from(out, (c: number): number => Math.round(c * 1e12) / 1e12 + 0);
}

// Rx(90): (x, y, z) -> (x, -z, y); Ry(90): (z, y, -x); Rz(90): (-y, x, z).
// The images of e_x and e_y fix the composed rotation.
describe("prepareComposeJointFactors", () => {
  test("composes flexion, abduction, twist as F A T for the flexion-abduction-twist order", () => {
    const q = prepareComposeJointFactors({ ...AXES, rotationOrder: "flexion-abduction-twist" })(QX, QY, QZ);
    // e_x -T-> e_y -A-> e_y -F-> e_z; e_y -T-> -e_x -A-> e_z -F-> -e_y.
    assert.deepEqual(image(q, { x: 1, y: 0, z: 0 }), [0, 0, 1]);
    assert.deepEqual(image(q, { x: 0, y: 1, z: 0 }), [0, -1, 0]);
  });

  test("composes A F T for a distal twist", () => {
    const q = prepareComposeJointFactors({ ...AXES, twistPlacement: "distal" })(QX, QY, QZ);
    // e_x -T-> e_y -F-> e_z -A-> e_x; e_y -T-> -e_x -F-> -e_x -A-> e_z.
    assert.deepEqual(image(q, { x: 1, y: 0, z: 0 }), [1, 0, 0]);
    assert.deepEqual(image(q, { x: 0, y: 1, z: 0 }), [0, 0, 1]);
  });

  test("composes T A F for a proximal twist, the default", () => {
    for (const basis of [{ ...AXES }, { ...AXES, twistPlacement: "proximal" as const }]) {
      const q = prepareComposeJointFactors(basis)(QX, QY, QZ);
      // e_x -F-> e_x -A-> -e_z -T-> -e_z; e_y -F-> e_z -A-> e_x -T-> e_y.
      assert.deepEqual(image(q, { x: 1, y: 0, z: 0 }), [0, 0, -1]);
      assert.deepEqual(image(q, { x: 0, y: 1, z: 0 }), [0, 1, 0]);
    }
  });
});
