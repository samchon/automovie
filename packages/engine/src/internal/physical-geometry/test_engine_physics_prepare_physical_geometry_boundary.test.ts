import {
  AutoMovieEngineQuaternion,
  AutoMovieEnginePhysicalGeometry as Geometry,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { PhysicalFixtures } from "../../../../../test/src/features/internal/PhysicalFixtures";
import { PhysicalTolerance } from "../../../../../test/src/features/internal/PhysicalTolerance";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export async function test_engine_physics_prepare_physical_geometry_boundary(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await Geometry.prepare();
  const sphere: IAutoMoviePhysicalShape =
    PhysicalFixtures.sphere().segments[0]!.shapes[0]!;
  function make(
    shape: IAutoMoviePhysicalShape,
    x: number,
    rotation: IAutoMovieRigidTransform["rotation"] = AutoMovieEngineQuaternion.identity(),
  ): IAutoMoviePreparePhysicalGeometry.ICollider {
    return {
      body: x === 0 ? "first" : "second",
      bone: "root",
      shape,
      pose: { position: { x, y: 0, z: 0 }, rotation },
    };
  }
  for (const prediction of [0, 1e-9]) {
    const contact: ReturnType<
      IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
    > = geometry.contact(make(sphere, 0), make(sphere, 0.2), 0, prediction);
    assert.ok(
      contact !== null &&
    nclose(contact.separation, 0, PhysicalTolerance.ROUNDING) &&
    contact.source === "geometric" &&
    contact.impulse === null,
      "original tangent has an actual zero-distance native witness",
    );
  }
  const shapes: IAutoMoviePhysicalShape[] = [
    sphere,
    { ...sphere, kind: "capsule", radius: 0.1, halfLength: 0.2 },
    { ...sphere, kind: "box", halfExtents: { x: 0.1, y: 0.2, z: 0.3 } },
  ];
  for (const original of shapes) {
    const shape: IAutoMoviePhysicalShape = {
      ...original,
      transform: {
        position: { x: 0, y: 0.3, z: 0.1 },
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
          x: 1,
          y: 0,
          z: 0,
        })(17),
      },
    };
    const first: IAutoMoviePreparePhysicalGeometry.ICollider = make(
      shape,
      0,
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
    );
    const second: IAutoMoviePreparePhysicalGeometry.ICollider = make(
      shape,
      0.2,
      first.pose.rotation,
    );
    const input: string = JSON.stringify({ first, second });
    const tangent: ReturnType<
      IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
    > = geometry.contact(first, second, 0);
    assert.ok(
      tangent !== null &&
    nclose(tangent.separation, 0, NATIVE_DISTANCE) &&
    tangent.impulse === null,
      `${shape.kind} offset tangent retains a geometric witness`,
    );
    second.pose.position.x = 0.2001;
    assert.equal(geometry.contact(first, second, 0), null);
    const predicted: ReturnType<
      IAutoMoviePreparePhysicalGeometry.IQueries["contact"]
    > = geometry.contact(first, second, 0, 0.001);
    assert.ok(
      predicted !== null &&
    predicted.separation > 0 &&
    nclose(predicted.separation, 0.0001, NATIVE_DISTANCE) &&
    predicted.impulse === null,
      `${shape.kind} explicit prediction retains positive native distance honestly`,
    );
    second.pose.position.x = 0.2;
    assert.equal(JSON.stringify({ first, second }), input);
  }
  assert.throws(
    (): ReturnType<IAutoMoviePreparePhysicalGeometry.IQueries["contact"]> =>
      geometry.contact(make(sphere, 0), make(sphere, 0.2), 0, -1),
    /Invalid physical contact query time or prediction/,
  );
}

/**
 * How far a native contact separation may stand from its closed form, metres:
 * the native query's own convergence, which stops at about 1e-7.
 */
const NATIVE_DISTANCE: number = 1e-7;
