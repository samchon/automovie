import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieBody,
  IAutoMoviePrimitiveShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { makeProp, primitivePart } from "../../../../test/src/features/internal/fixtures";
import { vclose } from "../../../../test/src/features/internal/predicates";

/** A transform at a point, uniformly scaled. */
function at(
  x: number,
  y: number,
  z: number,
  s: number = 1,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: s, y: s, z: s },
  };
}

/** A unit box. */
const UNIT: IAutoMoviePrimitiveShape = {
  type: "box",
  width: 1,
  height: 1,
  depth: 1,
};

export function test_engine_physics_center_of_mass(): void {
  // 1. The entry.
  const box = primitivePart("b", UNIT);
  function body(centerOfMass: IAutoMovieBody["centerOfMass"]): IAutoMovieBody {
    return {
      mass: 1,
      centerOfMass,
      friction: 0.5,
      restitution: 0.5,
    };
  }
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plane = primitivePart("p", { type: "plane", width: 2, depth: 2 });
  assert.deepEqual(
    [
    AutoMovieEnginePhysics.centerOfMass(makeProp([box], body({ x: 0.5, y: 0, z: 0 }))),
    AutoMovieEnginePhysics.centerOfMass(makeProp([box], body(null))),
    AutoMovieEnginePhysics.centerOfMass(makeProp([box])),
    AutoMovieEnginePhysics.centerOfMass(makeProp([plane])),
    AutoMovieEnginePhysics.deriveCenterOfMass(makeProp([plane])),
],
    [{ x: 0.5, y: 0, z: 0 }, origin, origin, null, null],
    "the entry",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.deriveCenterOfMass(makeProp([
    {
        id: "m",
        name: null,
        geometry: {
            type: "mesh",
            mesh: {
                positions: [0, 0, 0],
                normals: null,
                uvs: null,
                indices: null,
                skin: null,
            },
        },
        material: null,
        attachedBone: null,
        transform: null,
    },
])),
    null,
    "mesh only",
  );

  // 2. Derived by volume.
  function derived(parts: Parameters<typeof makeProp>[0]): IAutoMovieVector3 {
    return AutoMovieEnginePhysics.deriveCenterOfMass(makeProp(parts))!;
  }
  assert.ok(
    vclose(derived([primitivePart("b", UNIT, at(1, 2, 3))]), {
    x: 1,
    y: 2,
    z: 3,
}) &&
    vclose(derived([
        primitivePart("l", UNIT, at(-1, 0, 0)),
        primitivePart("r", UNIT, at(1, 0, 0)),
    ]), origin) &&
    vclose(derived([
        primitivePart("small", UNIT, at(0, 0, 0)),
        primitivePart("big", { type: "box", width: 2, height: 2, depth: 2 }, at(3, 0, 0)),
    ]), { x: 24 / 9, y: 0, z: 0 }) &&
    vclose(derived([
        primitivePart("plain", UNIT, at(0, 0, 0)),
        primitivePart("scaled", UNIT, at(3, 0, 0, 2)),
    ]), { x: 24 / 9, y: 0, z: 0 }) &&
    vclose(derived([
        primitivePart("c", { type: "cone", radius: 1, height: 4 }, at(0, 5, 0)),
    ]), { x: 0, y: 6, z: 0 }),
    "derived by volume",
  );
}
