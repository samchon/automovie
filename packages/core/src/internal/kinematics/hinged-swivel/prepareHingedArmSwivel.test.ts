import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHingedChainGeometry, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareHingedArmArticulation } from "../../hinged-arm-articulation/prepareHingedArmArticulation";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const multiply = AutoMovieGeometryQuaternion.multiply;
const prepareHingedArmSwivel = AutoMovieGeometryKinematicsOperations.prepareHingedArmSwivel;
const prepareReadHingedArmSwivel = AutoMovieGeometryKinematicsOperations.prepareReadHingedArmSwivel;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const REST: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function chain(): IAutoMovieHingedChainGeometry {
  return {
    upper: { worldPosition: { ...ORIGIN }, worldRotation: { ...REST } },
    midOffset: { x: 0, y: -1, z: 0 },
    midRest: { ...REST },
    endOffset: { x: 0, y: -1, z: 0 },
    hinge: { x: 1, y: 0, z: 0 },
    target: { x: 0, y: -1, z: -1 },
  };
}

function near(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `received ${actual}, expected ${expected}`,
  );
}

function endpoint(
  geometry: IAutoMovieHingedChainGeometry,
  upper: IAutoMovieQuaternion,
  lower: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const localEnd = rotateVector(
    lower,
    geometry.endOffset,
  );
  const placed = multiply(
    geometry.upper.worldRotation,
    upper,
  );
  const swung = rotateVector(placed, {
    x: geometry.midOffset.x + localEnd.x,
    y: geometry.midOffset.y + localEnd.y,
    z: geometry.midOffset.z + localEnd.z,
  });
  const root = geometry.upper.worldPosition;
  return { x: root.x + swung.x, y: root.y + swung.y, z: root.z + swung.z };
}

describe("prepareHingedArmSwivel", () => {
  test("holds the same bent endpoint on both hinge branches during a swivel", () => {
    const geometry = chain();
    const bind = prepareHingedArmSwivel(geometry)(geometry.upper);
    const goal = bind.target(geometry.target);
    const branches = goal.branches();
    assert.ok(branches);
    assert.equal(branches.length, 2);
    const angles = branches.map(({ theta }) => theta).sort((a, b) => a - b);
    near(angles[0]!, -Math.PI / 2);
    near(angles[1]!, Math.PI / 2);
    const read = prepareReadHingedArmSwivel(geometry);
    for (const { theta, shortfall } of branches) {
      assert.equal(shortfall, 0);
      const { upper, lower } = goal.pose(theta)(200);
      const at = endpoint(geometry, upper, lower);
      near(at.x, 0);
      near(at.y, -1);
      near(at.z, -1);
      near(read(geometry.upper, geometry.target, upper, theta), -160, 1e-9);
    }
    const restricted = bind
      .target(geometry.target, { min: 0, max: Math.PI / 4 })
      .branches();
    assert.ok(restricted && restricted.length === 2);
    const [straight, bent] = restricted.sort((a, b) => a.theta - b.theta);
    near(straight!.theta, 0);
    near(bent!.theta, Math.PI / 4);
    // The radius of the two unit links at each stop exceeds the target distance.
    near(straight!.shortfall, 2 - Math.SQRT2);
    near(bent!.shortfall, Math.sqrt(2 + Math.SQRT2) - Math.SQRT2);
  });

  test("snapshots link and target geometry and reports reach shortfall", () => {
    const geometry = chain();
    const bind = prepareHingedArmSwivel(geometry)(geometry.upper);
    const goal = bind.target(geometry.target);
    geometry.midOffset.y = 0;
    geometry.upper.worldPosition.x = 8;
    geometry.target.y = 10;
    assert.equal(goal.branches()?.length, 2);
    const far = bind.target({ x: 0, y: -5, z: 0 });
    assert.deepEqual(far.branches(), [{ theta: 0, shortfall: 3 }]);
    assert.deepEqual(bind.target({ x: 0, y: -2, z: 0 }).branches(), [
      { theta: 0, shortfall: 0 },
    ]);
    assert.equal(bind.target(ORIGIN).branches(), null);
    assert.equal(
      prepareHingedArmSwivel(geometry)(geometry.upper)
        .target(geometry.target)
        .branches(),
      null,
    );
    assert.equal(
      prepareHingedArmArticulation({})({
        prepared: far,
        score: () => ({ overshoot: 0, deviation: 0 }),
      })?.shortfall,
      3,
    );
  });
});
