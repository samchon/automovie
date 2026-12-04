import {
  AutoMovieEngineMatrix4,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../test/src/support/numeric/vclose";

/**
 * The vector, quaternion and matrix component readers that other engine code
 * shares.
 *
 * Scenarios:
 *
 * 1. A vector's copy, tuple and components hold (1, 2, 3), and the copy is
 *    another record.
 * 2. `equals` compares exactly: 3 and 3 + 2^-51 differ.
 * 3. The mean of (0, 0, 0), (3, 0, 0) and (0, 6, 9) is (1, 2, 3).
 * 4. (3, 7, 4) lies (3, 0, 4) in plan, and 5 from the origin in plan.
 * 5. A box from 0 to (1, 2, 3) has eight corners, Z fastest.
 * 6. A quaternion's parts are stored as given; a copy is another record; the
 *    identity and a 60 degree turn have the dot product cos 30.
 * 7. A matrix that doubles X, turns nothing and moves by (5, 5, 5) maps the
 *    direction (1, 1, 1) to (2, 1, 1).
 */
export function test_engine_math_vector3_components(): void {
  // 1.
  const v: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const copy: IAutoMovieVector3 = AutoMovieEngineVector3.copy(v);
  TestValidator.predicate("the copy is another record", copy !== v);
  TestValidator.equals("the copy holds the components", copy, v);
  TestValidator.equals(
    "the tuple holds them in order",
    AutoMovieEngineVector3.toTuple(v),
    [1, 2, 3],
  );
  TestValidator.equals(
    "each component reads by its axis",
    [0, 1, 2].map((axis: number): number =>
      AutoMovieEngineVector3.component(v, axis),
    ),
    [1, 2, 3],
  );

  // 2.
  TestValidator.predicate(
    "equal components are equal",
    AutoMovieEngineVector3.equals(v, copy),
  );
  TestValidator.predicate(
    "the next number above differs",
    !AutoMovieEngineVector3.equals(v, { ...v, z: 3 + 2 ** -51 }),
  );

  // 3.
  TestValidator.predicate(
    "the mean is the centroid",
    vclose(
      AutoMovieEngineVector3.mean([
        { x: 0, y: 0, z: 0 },
        { x: 3, y: 0, z: 0 },
        { x: 0, y: 6, z: 9 },
      ]),
      v,
      1e-12,
    ),
  );

  // 4.
  const raised: IAutoMovieVector3 = { x: 3, y: 7, z: 4 };
  TestValidator.equals(
    "the horizontal part drops the height",
    AutoMovieEngineVector3.horizontal(raised),
    { x: 3, y: 0, z: 4 },
  );
  TestValidator.predicate(
    "the plan distance ignores the height",
    nclose(
      AutoMovieEngineVector3.horizontalDistance(raised, { x: 0, y: 0, z: 0 }),
      5,
      1e-12,
    ),
  );

  // 5.
  TestValidator.equals(
    "a box lists its corners with Z fastest",
    AutoMovieEngineVector3.boxCorners(
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 2, z: 3 },
    ).map(AutoMovieEngineVector3.toTuple),
    [
      [0, 0, 0],
      [0, 0, 3],
      [0, 2, 0],
      [0, 2, 3],
      [1, 0, 0],
      [1, 0, 3],
      [1, 2, 0],
      [1, 2, 3],
    ],
  );

  // 6.
  const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.create(1, 2, 3, 4);
  TestValidator.equals("a quaternion's parts are stored", q, {
    x: 1,
    y: 2,
    z: 3,
    w: 4,
  });
  const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.copy(q);
  TestValidator.predicate("its copy is another record", turned !== q);
  TestValidator.equals("its copy holds the parts", turned, q);
  TestValidator.predicate(
    "the dot product is the cosine of half the turn",
    nclose(
      AutoMovieEngineQuaternion.dot(
        AutoMovieEngineQuaternion.identity(),
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(60),
      ),
      Math.sqrt(3) / 2,
      1e-12,
    ),
  );

  // 7.
  TestValidator.equals(
    "a direction takes the basis and no translation",
    AutoMovieEngineMatrix4.transformDirection(
      [2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 5, 5, 1],
      { x: 1, y: 1, z: 1 },
    ),
    { x: 2, y: 1, z: 1 },
  );
}
