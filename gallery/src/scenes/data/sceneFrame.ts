import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

/** Standard gravity (BIPM 3rd CGPM, 1901), m/s². */
export const STANDARD_GRAVITY: number = 9.80665;

const DEG2RAD: number = Math.PI / 180;

function toThreeQuat(q: IAutoMovieQuaternion): THREE.Quaternion {
  return new THREE.Quaternion(q.x, q.y, q.z, q.w);
}

function fromThreeQuat(q: THREE.Quaternion): IAutoMovieQuaternion {
  return { x: q.x, y: q.y, z: q.z, w: q.w };
}

function toThreeVec(v: IAutoMovieVector3): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z);
}

function fromThreeVec(v: THREE.Vector3): IAutoMovieVector3 {
  return { x: v.x, y: v.y, z: v.z };
}

/**
 * Pure frame and vector helpers backed by `three` (a production scaffold
 * dependency) so scene records never import undeclared engine packages.
 */
export namespace sceneFrame {
  export function axisAngle(
    axis: IAutoMovieVector3,
    degrees: number,
  ): IAutoMovieQuaternion {
    return fromThreeQuat(
      new THREE.Quaternion().setFromAxisAngle(
        toThreeVec(axis).normalize(),
        degrees * DEG2RAD,
      ),
    );
  }

  export function multiply(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return fromThreeQuat(toThreeQuat(a).multiply(toThreeQuat(b)));
  }

  export function rotateVector(
    rotation: IAutoMovieQuaternion,
    vector: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return fromThreeVec(toThreeVec(vector).applyQuaternion(toThreeQuat(rotation)));
  }

  /** Frame whose `+Y` runs along `out` and `+X` runs along `along` orthogonalized to `out`. */
  export function facing(
    at: IAutoMovieVector3,
    out: IAutoMovieVector3,
    along: IAutoMovieVector3,
  ): IAutoMovieTransform {
    const y = toThreeVec(out).normalize();
    const x = toThreeVec(along);
    x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new THREE.Vector3().crossVectors(x, y).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(x, y, z),
    );
    return {
      translation: { x: at.x, y: at.y, z: at.z },
      rotation: fromThreeQuat(q),
      scale: { x: 1, y: 1, z: 1 },
    };
  }

  /** Express `child` in `parent`'s rigid frame. */
  export function relative(
    parent: IAutoMovieRigidTransform,
    child: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const inverse = toThreeQuat(parent.rotation).invert();
    const position = toThreeVec(child.position)
      .sub(toThreeVec(parent.position))
      .applyQuaternion(inverse);
    const rotation = inverse.clone().multiply(toThreeQuat(child.rotation));
    return {
      position: fromThreeVec(position),
      rotation: fromThreeQuat(rotation),
    };
  }

  export function add(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
    return fromThreeVec(toThreeVec(a).add(toThreeVec(b)));
  }

  export function subtract(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
    return fromThreeVec(toThreeVec(a).sub(toThreeVec(b)));
  }

  export function scale(v: IAutoMovieVector3, factor: number): IAutoMovieVector3 {
    return fromThreeVec(toThreeVec(v).multiplyScalar(factor));
  }

  export function addScaled(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    factor: number,
  ): IAutoMovieVector3 {
    return fromThreeVec(toThreeVec(a).addScaledVector(toThreeVec(b), factor));
  }

  export function normalize(v: IAutoMovieVector3): IAutoMovieVector3 {
    return fromThreeVec(toThreeVec(v).normalize());
  }

  /** Where a person stands and what they face: a floor point, metres, and a heading, degrees; 0 faces +Z. */
  export interface IMark {
    x: number;
    z: number;
    yaw: number;
  }

  /**
   * A world point told from a mark.
   *
   * @param mark The mark.
   * @param ahead Metres ahead of it, behind it when negative.
   * @param height Metres above the floor.
   * @param left Metres to the left of who faces its heading, to the right when negative.
   * @returns The point.
   */
  export function before(mark: IMark, ahead: number, height: number, left: number = 0): IAutoMovieVector3 {
    const { x, z } = rotateVector(axisAngle({ x: 0, y: 1, z: 0 }, mark.yaw), { x: left, y: 0, z: ahead });
    return { x: mark.x + x, y: height, z: mark.z + z };
  }

  /** Horizontal heading in degrees where 0 faces `+Z` and +90 faces `+X`. */
  export function heading(v: IAutoMovieVector3): number {
    return (Math.atan2(v.x, v.z) * 180) / Math.PI;
  }
}
