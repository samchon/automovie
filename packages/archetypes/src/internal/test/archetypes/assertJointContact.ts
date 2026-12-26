import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryMeshTopologyOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** A point on the hinge axis belongs to both drawings through the whole turn. */
export function assertJointContact(
  reader: IAutoMovieModelReader,
  hinge: string,
  point: IAutoMovieVector3,
  first: string,
  second: string,
): void {
  const joint = reader.joints.find(({ id }) => id === hinge);
  assert.ok(joint?.kind === "hinge" && joint.parts.includes(second), hinge);
  const parent = reader.joints.find(({ parts }) => parts.includes(first));
  assert.equal(joint.parent, parent?.id ?? null, hinge);
  // Only points on the rotation axis stay fixed under a nontrivial turn.
  // Follow the same material point to exclude contact at a different point.
  assert.equal(joint.axes.length, 1);
  const axis = joint.axes[0]!;
  assert.equal(axis.unit, "deg");
  const turn = axis.range?.find((angle) => angle !== 0);
  assert.ok(turn !== undefined && Math.abs(turn) < 360, hinge);
  const frame = (angle: number) => {
    const result = reader.read({ type: "pose", state: { [hinge]: [angle] } });
    assert.deepEqual(result.warnings ?? [], []);
    const { parts } = requireArchetypeFixture(result);
    const transform = parts.find(({ id }) => id === second)?.transform;
    assert.ok(transform, second);
    assert.deepEqual(transform.scale, { x: 1, y: 1, z: 1 });
    return { position: transform.translation, rotation: transform.rotation };
  };
  const rest = frame(0);
  const turned = frame(turn);
  assert.notDeepEqual(turned.rotation, rest.rotation, hinge);
  const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(rest)(point);
  const moved = AutoMovieGeometryRigidTransform.preparePoint(turned)(local);
  const drift = AutoMovieGeometryVector3.distance(moved, point);
  assert.ok(drift <= 1e-10, `${hinge} contact moves by ${drift} m at ${turn} degrees`);
  for (const part of [first, second]) {
    const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} }));
    const nearest = AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint(
      mesh.positions,
      AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf(mesh, part),
    )([point.x, point.y, point.z]);
    assert.ok(nearest, part);
    assert.ok(nearest.distance <= 1e-10, `${part} misses the hinge by ${nearest.distance} m`);
  }
}
