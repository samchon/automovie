import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import * as THREE from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";

/** The surface of a prop's physical shape in the shape's own frame. */
export function buildCaptureShape(shape: IAutoMoviePhysicalShape): THREE.BufferGeometry {
  switch (shape.kind) {
    case "sphere":
      return new THREE.SphereGeometry(shape.radius, 24, 16);
    case "capsule":
      return new THREE.CapsuleGeometry(shape.radius, 2 * shape.halfLength, 8, 16);
    case "box":
      return new THREE.BoxGeometry(
        2 * shape.halfExtents.x,
        2 * shape.halfExtents.y,
        2 * shape.halfExtents.z,
      );
    case "hull":
      return new ConvexGeometry(shape.points.map(({ x, y, z }) => new THREE.Vector3(x, y, z)));
  }
}
