import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_physics_gjk_local_support(): void {
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const root: IAutoMovieRigidTransform = at({ x: 0, y: 0, z: 0 });
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "fixture",
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    transform: root,
  };
  const boxSupport = AutoMovieEnginePhysics.preparePhysicalShapeGjkSupport(box);
  const axis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  assert.ok(
    vclose(boxSupport(root)(axis), { x: 0.5, y: 0.5, z: 0.5 }, 1e-12),
    "the mapped box picks positive coordinates on a tie",
  );
  const capsule: IAutoMoviePhysicalShape = {
    id: "capsule",
    material: box.material,
    kind: "capsule",
    radius: 0.1,
    halfLength: 0.4,
    transform: root,
  };
  const support =
    AutoMovieEnginePhysics.preparePhysicalShapeGjkSupport(capsule)(root);
  assert.ok(
    vclose(support(axis), { x: 0.1, y: 0.4, z: 0 }, 1e-12),
    "the mapped capsule picks its positive Y core end on a tie",
  );
  for (const turn of [
    identity,
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  ]) {
    const second: IAutoMovieRigidTransform = at(
      AutoMovieEngineQuaternion.rotateVector(turn, { x: 3, y: 0, z: 0 }),
      turn,
    );
    const first: AutoMovieEnginePhysicsGjkTypes.Support = boxSupport(
      at(root.position, turn),
    );
    const other: AutoMovieEnginePhysicsGjkTypes.Support = boxSupport(second);
    const witness = AutoMovieEnginePhysics.physicalShapeGjkWitness(
      first,
      other,
      1e-9,
    );
    assert.ok(nclose(witness.distance, 2, 1e-9), "the box gap is 2 m in both orientations");
    if (turn === identity) {
      const again = AutoMovieEnginePhysics.physicalShapeGjkWitness(
        first,
        other,
        1e-9,
      );
      assert.ok(
        nclose(witness.point.x, 2.5, 1e-9) &&
    Math.abs(witness.point.y) <= 0.5 &&
    Math.abs(witness.point.z) <= 0.5 &&
    vclose(witness.point, again.point, 1e-12),
        "the cold result repeats a point on the near face",
      );
    }
  }

  const sphere: IAutoMoviePhysicalShapeSphere = {
    id: "sphere",
    material: box.material,
    kind: "sphere",
    radius: 0.25,
    transform: root,
  };
  const small = AutoMovieEnginePhysics.preparePhysicalShapeGjkSupport(sphere);
  const large = AutoMovieEnginePhysics.preparePhysicalShapeGjkSupport({
    ...sphere,
    radius: 0.5,
  });
  const a: AutoMovieEnginePhysicsGjkTypes.Support = small(root);
  const b: AutoMovieEnginePhysicsGjkTypes.Support = large(
    at({ x: 0, y: -2, z: 0 }),
  );
  const aPoint: IAutoMovieVector3 = { x: 0, y: -0.25, z: 0 };
  const bPoint: IAutoMovieVector3 = { x: 0, y: -1.5, z: 0 };
  pointOnSecond(a, b, bPoint);
  pointOnSecond(b, a, aPoint);

  const turn: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
  const turnedA: AutoMovieEnginePhysicsGjkTypes.Support = small(
    at({ x: 8, y: 4, z: 0 }, turn),
  );
  const turnedB: AutoMovieEnginePhysicsGjkTypes.Support = large(
    at({ x: 8, y: 6, z: 0 }, turn),
  );
  pointOnSecond(turnedA, turnedB, { x: 8, y: 5.5, z: 0 });
  pointOnSecond(turnedB, turnedA, { x: 8, y: 4.25, z: 0 });

  const shared: IAutoMovieVector3 = { ...root.position };
  pointOnSecond(
    (direction) => {
      pointOnSecond(turnedA, turnedB, { x: 8, y: 5.5, z: 0 });
      return Object.assign(shared, a(direction));
    },
    (direction) => Object.assign(shared, b(direction)),
    bPoint,
  );

  function at(
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion = identity,
  ): IAutoMovieRigidTransform {
    return { position, rotation };
  }

  function pointOnSecond(
    first: AutoMovieEnginePhysicsGjkTypes.Support,
    second: AutoMovieEnginePhysicsGjkTypes.Support,
    point: IAutoMovieVector3,
  ): void {
    const measured = AutoMovieEnginePhysics.physicalShapeGjkWitness(
      first,
      second,
      1e-9,
    );
    assert.ok(
      nclose(measured.distance, 1.25, 1e-9) &&
    vclose(measured.point, point, 1e-9),
      "the cold result reaches the unique second-sphere point",
    );
  }
}
