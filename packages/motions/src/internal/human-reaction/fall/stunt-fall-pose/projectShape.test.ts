import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { projectShape } from "./projectShape";
import { shapeFrame } from "./shapeFrame";

function turn(axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  const n: number = Math.hypot(axis.x, axis.y, axis.z);
  const s: number = Math.sin(half) / n;
  return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: Math.cos(half) };
}

const POSE: IAutoMovieRigidTransform = {
  position: { x: 0.4, y: 1.2, z: -0.3 },
  rotation: turn({ x: 1, y: 2, z: -1 }, 37),
};
const LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0.1, y: -0.05, z: 0.2 },
  rotation: turn({ x: 0, y: 1, z: 1 }, -55),
};
const NORMALS: readonly IAutoMovieVector3[] = [
  { x: 0, y: 1, z: 0 },
  { x: 0, y: -1, z: 0 },
  AutoMovieEngineVector3.normalize({ x: 1, y: 1, z: 0.5 }),
  AutoMovieEngineVector3.normalize({ x: -0.3, y: 0.2, z: -1 }),
];

/** The least height along the normal over the shape's placed defining points. */
function least(points: readonly IAutoMovieVector3[], normal: IAutoMovieVector3, inflate: number): number {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(POSE.rotation, LOCAL.rotation);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    POSE.position,
    AutoMovieEngineQuaternion.rotateVector(POSE.rotation, LOCAL.position),
  );
  return (
    Math.min(
      ...points.map((p: IAutoMovieVector3): number =>
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.add(centre, AutoMovieEngineQuaternion.rotateVector(rotation, p)),
          normal,
        ),
      ),
    ) - inflate
  );
}

test("is the support height of a sphere: centre minus radius", () => {
  for (const normal of NORMALS)
    assert.ok(
      Math.abs(
        projectShape(shapeFrame(POSE, { id: "s", material: "m", transform: LOCAL, kind: "sphere", radius: 0.12 }), normal) -
          least([{ x: 0, y: 0, z: 0 }], normal, 0.12),
      ) < 1e-12,
    );
});

test("is the support height of a capsule over its local Y segment", () => {
  for (const normal of NORMALS)
    assert.ok(
      Math.abs(
        projectShape(
          shapeFrame(POSE, { id: "s", material: "m", transform: LOCAL, kind: "capsule", radius: 0.05, halfLength: 0.3 }),
          normal,
        ) - least([{ x: 0, y: 0.3, z: 0 }, { x: 0, y: -0.3, z: 0 }], normal, 0.05),
      ) < 1e-12,
    );
});

test("is the support height of a box over its eight corners", () => {
  const h: IAutoMovieVector3 = { x: 0.2, y: 0.05, z: 0.4 };
  const corners: IAutoMovieVector3[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
    corners.push({ x: sx * h.x, y: sy * h.y, z: sz * h.z });
  for (const normal of NORMALS)
    assert.ok(
      Math.abs(
        projectShape(shapeFrame(POSE, { id: "s", material: "m", transform: LOCAL, kind: "box", halfExtents: h }), normal) -
          least(corners, normal, 0),
      ) < 1e-12,
    );
});

test("is the least projection of a hull's points", () => {
  const points: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0.3, y: 0, z: 0 },
    { x: 0, y: 0.2, z: 0.1 },
    { x: -0.1, y: -0.2, z: 0.25 },
  ];
  for (const normal of NORMALS)
    assert.ok(
      Math.abs(
        projectShape(shapeFrame(POSE, { id: "s", material: "m", transform: LOCAL, kind: "hull", points }), normal) -
          least(points, normal, 0),
      ) < 1e-12,
    );
});
