import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_hinged_arm_swivel(): void {
  function chain(
    target: IAutoMovieVector3,
    range?: IAutoMovieHingedChainGeometry["range"],
  ): IAutoMovieHingedChainGeometry {
    return {
      upper: {
        worldPosition: { x: 0, y: 0, z: 0 },
        worldRotation: AutoMovieEngineQuaternion.identity(),
      },
      midOffset: { x: 0, y: -1, z: 0 },
      midRest: AutoMovieEngineQuaternion.identity(),
      endOffset: { x: 0, y: -1, z: 0 },
      hinge: { x: 1, y: 0, z: 0 },
      target,
      ...(range === undefined ? {} : { range }),
    };
  }
  const bent: IAutoMovieVector3 = { x: 0, y: -1, z: -1 };
  function near(a: number, b: number, e: number = 1e-12): boolean {
    return Math.abs(a - b) <= e;
  }

  // 1.
  const geometry = chain(bent);
  const preparedArm = AutoMovieEngineHingedArmSwivel.prepare(geometry)(
    geometry.upper,
  );
  const bentTarget = preparedArm.target(bent);
  const readSwivel = AutoMovieEngineHingedArmSwivel.prepareRead(geometry);
  const stops = bentTarget.branches()!;
  assert.ok(
    stops.length === 2 &&
    near(Math.abs(stops[0]!.theta), Math.PI / 2) &&
    near(stops[0]!.theta, -stops[1]!.theta) &&
    stops.every((s) => s.shortfall === 0),
    "branches",
  );

  // 2.
  assert.deepEqual(
    preparedArm.target({ x: 0, y: -2, z: 0 }).branches(),
    [{ theta: 0, shortfall: 0 }],
    "extended",
  );
  const far = preparedArm.target({ x: 0, y: -5, z: 0 }).branches()!;
  assert.ok(far.length === 1 && far[0]!.theta === 0 && near(far[0]!.shortfall, 3), "far");

  // 3.
  const ranged = preparedArm.target(bent, { min: 0, max: Math.PI / 4 }).branches()!;
  assert.ok(
    ranged
    .map((s) => s.theta)
    .sort((a: number, b: number): number => a - b)
    .every((t: number, i: number): boolean => near(t, [0, Math.PI / 4][i]!)) && ranged.every((s) => s.shortfall > 0),
    "range",
  );

  // 4.
  for (const stop of stops) {
    const posed = bentTarget.pose(stop.theta);
    for (const swivel of [0, 37, 200]) {
      const { upper, lower } = posed(swivel);
      const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
      const end: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        upper,
        AutoMovieEngineVector3.add(
          down,
          AutoMovieEngineQuaternion.rotateVector(lower, down),
        ),
      );
      assert.ok(
        AutoMovieEngineVector3.distance(end, bent) <= 1e-12,
        `lands ${stop.theta} ${swivel}`,
      );
      const read: number = readSwivel(geometry.upper, bent, upper, stop.theta);
      assert.ok(
        near(read, swivel > 180 ? swivel - 360 : swivel, 1e-9),
        `read ${stop.theta} ${swivel}`,
      );
    }
  }

  // 5.
  assert.deepEqual(
    [
    AutoMovieEngineHingedArmSwivel.prepare({ ...geometry, midOffset: { x: 0, y: 0, z: 0 } })(geometry.upper).target(bent).branches(),
    preparedArm.target({ x: 0, y: 0, z: 0 }).branches(),
],
    [null, null],
    "none",
  );

  const point: IAutoMovieVector3 = { x: 0, y: -1, z: -1 };
  const source: IAutoMovieHingedChainGeometry = chain(point);
  const prepared: IAutoMovieHingedArmSwivel.IPrepared =
    AutoMovieEngineHingedArmSwivel.prepare(source)(source.upper);
  source.midOffset.y = 0;
  source.upper.worldPosition.x = 8;
  source.upper.worldRotation.x = 1;
  source.upper.worldRotation.w = 0;
  const target: IAutoMovieHingedArmSwivel.IPreparedTarget =
    prepared.target(point);
  point.y = 10;
  const branches: ReturnType<typeof target.branches> = target.branches();
  const preparationRoundoff: number = 64 * Number.EPSILON;
  assert.ok(
    branches?.length === 2 &&
    branches.every(({ theta, shortfall }) => near(Math.abs(theta), Math.PI / 2, preparationRoundoff) &&
        shortfall === 0),
    "the prepared right-angle target retains both unstopped branches",
  );
  const { upper, lower } = target.pose(branches![0]!.theta)(0);
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const end: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    upper,
    AutoMovieEngineVector3.add(
      down,
      AutoMovieEngineQuaternion.rotateVector(lower, down),
    ),
  );
  assert.ok(
    AutoMovieEngineVector3.distance(end, bent) <= preparationRoundoff,
    "the prepared branch still lands on its own point",
  );
  assert.deepEqual(
    prepared.target({ x: 0, y: -2, z: 0 }).branches(),
    [{ theta: 0, shortfall: 0 }],
    "a subsequent target has its own span",
  );
}
