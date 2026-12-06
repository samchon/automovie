import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { tailEquineBankArchetype } from "./tailEquineBankArchetype";

/** A capsule bar of the given length, centred at (0, 1, -1) and tilted 30 degrees from vertical toward -z. */
function bar(id: string, height: number): IAutoMovieModelPart {
  return {
    id,
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape: { type: "capsule", radius: 0.04, height } },
    transform: {
      translation: { x: 0, y: 1, z: -1 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

describe("tailEquineBankArchetype", (): void => {
  test("takes the tail bar's lower end and its radius", (): void => {
    const tail = tailEquineBankArchetype([bar("trunk", 1), bar("tail", 0.6)]);
    // Half the bar, 0.3 m, tilted 30 degrees: 0.3 cos 30 down and 0.3 sin 30 along the tilt.
    const lower = { x: 0, y: 1 - 0.3 * Math.cos(Math.PI / 6), z: -1 - 0.3 * Math.sin(Math.PI / 6) };
    assert.ok(AutoMovieEngineVector3.distance(tail.end, lower) <= 1e-12);
    assert.equal(tail.radius, 0.04);
  });

  test("refuses a model without a tail bar", (): void => {
    assert.throws((): unknown => tailEquineBankArchetype([bar("trunk", 1)]), RangeError);
    const ball: IAutoMovieModelPart = { ...bar("tail", 1), geometry: { type: "primitive", shape: { type: "sphere", radius: 0.1 } } };
    assert.throws((): unknown => tailEquineBankArchetype([ball]), RangeError);
    assert.throws((): unknown => tailEquineBankArchetype([{ ...bar("tail", 1), transform: null }]), RangeError);
  });
});
