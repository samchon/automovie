import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../../internal/collider-placement/bounds/HumanColliderBound";

/*
 * Prepare one collider segment as the segment other segments' probes are read
 * in: its shapes, then its placement of one pose.
 *
 * A reading may be handed an array to receive each probe's room: the most, over
 * the shapes, of the shape's bounding-sphere radius less the probe's distance
 * from its centre. A shape lies inside its bounding sphere, so a point's depth
 * in it is no more than its depth in the sphere, and the room bounds the
 * probe's depth from above where it is positive; it is a distance difference,
 * so it moves no faster than the probe and the segment move apart, which is
 * what a conservative-advancement certificate needs.
 * Parameter shapes: The shapes of the segment the probes are read in, in its
 * frame.
 * Returns: The reader, at the segment's placement, of how deep each probe of
 * another placed segment lies in it: the probes in that segment's frame, the
 * segment and the optional room array, giving metres per probe, zero outside.
 */
export function prepareMotionHumanAuditDepths(
  shapes: readonly IAutoMoviePhysicalShape[],
): (placed: IAutoMovieMotionHumanColliders.IPlaced) => (
  probes: readonly IAutoMovieVector3[],
  a: IAutoMovieMotionHumanColliders.IPlaced,
  room?: Float64Array,
) => Float64Array {
  // Each shape's bounding sphere in the segment's frame: a probe outside it
  // is outside the shape, which then adds no depth.
  const balls: IProbeBall[] = shapes.map(
    (shape: IAutoMoviePhysicalShape): IProbeBall => {
      const ball: IAutoMovieMotionHumanColliders.IBall =
        HumanColliderBound(shape);
      const squared: number = ball.radius * ball.radius;
      return {
        centre: AutoMovieEngineVector3.add(
          shape.transform.position,
          AutoMovieEngineQuaternion.rotateVector(shape.transform.rotation, ball.centre),
        ),
        radius: ball.radius,
        outsideSquared:
          squared >= 2 ** -1000 &&
          squared <= 2 ** 1000 &&
          Math.sqrt(squared) >= ball.radius
            ? squared
            : Infinity,
      };
    },
  );

  // Each hull's inverse turn and faces, read off the engine's hull of its
  // points, here, so a probe reads them only.
  const inverses: (IAutoMovieQuaternion | undefined)[] = shapes.map(
    (shape: IAutoMoviePhysicalShape): IAutoMovieQuaternion | undefined =>
      shape.kind === "hull"
        ? AutoMovieEngineQuaternion.inverse(shape.transform.rotation)
        : undefined,
  );
  const hulls: (IAutoMoviePhysicalHullFaces.IFace[] | undefined)[] =
    shapes.map(
      (
        shape: IAutoMoviePhysicalShape,
      ): IAutoMoviePhysicalHullFaces.IFace[] | undefined =>
        shape.kind === "hull" ? AutoMovieEnginePhysics.physicalShapeHull(shape).faces : undefined,
    );
  const distances = shapes.map((shape) =>
    shape.kind === "hull" ? undefined : prepareDistance(shape),
  );
  return ({ pose }: IAutoMovieMotionHumanColliders.IPlaced) => {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      pose.rotation,
    );
    return (
      probes: readonly IAutoMovieVector3[],
      a: IAutoMovieMotionHumanColliders.IPlaced,
      room?: Float64Array,
    ): Float64Array => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        inverse,
        a.pose.rotation,
      );
      const position: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(a.pose.position, pose.position),
      );
      const out: Float64Array = new Float64Array(probes.length);
      const rx: number = rotation.x;
      const ry: number = rotation.y;
      const rz: number = rotation.z;
      const rw: number = rotation.w;
      for (let k: number = 0; k < probes.length; k++) {
        // The probe in the segment's frame: `position + rotation * probe`, in
        // the engine's own expressions (`readRotatedVector`, `AutoMovieEngineVector3.add`) on
        // components, so each value is the one the record forms gave.
        const probe: IAutoMovieVector3 = probes[k]!;
        const tx: number = 2 * (ry * probe.z - rz * probe.y);
        const ty: number = 2 * (rz * probe.x - rx * probe.z);
        const tz: number = 2 * (rx * probe.y - ry * probe.x);
        const lx: number = position.x + (probe.x + rw * tx + (ry * tz - rz * ty));
        const ly: number = position.y + (probe.y + rw * ty + (rz * tx - rx * tz));
        const lz: number = position.z + (probe.z + rw * tz + (rx * ty - ry * tx));
        const local: IAutoMovieVector3 = { x: lx, y: ly, z: lz };
        let deepest: number = 0;
        let roomy: number = -Infinity;
        for (let s: number = 0; s < shapes.length; s++) {
          const shape: IAutoMoviePhysicalShape = shapes[s]!;
          const ball: IProbeBall = balls[s]!;
          const bx: number = lx - ball.centre.x;
          const by: number = ly - ball.centre.y;
          const bz: number = lz - ball.centre.z;
          const squared: number = bx * bx + by * by + bz * bz;
          // `AutoMovieEngineVector3.distance`: the square root wherever the square neither
          // underflows nor overflows, its own scaled form elsewhere.
          const ordinary: boolean = squared >= 2 ** -1000 && squared <= 2 ** 1000;
          // Monotonicity of sqrt proves the original outside comparison.
          if (room === undefined && ordinary && squared >= ball.outsideSquared)
            continue;
          const apart: number = ordinary
            ? Math.sqrt(squared)
            : AutoMovieEngineVector3.distance(
                { x: lx, y: ly, z: lz },
                ball.centre,
              );
          if (room !== undefined) roomy = Math.max(roomy, ball.radius - apart);
          if (apart >= ball.radius) continue;
          const distance: AutoMovieEnginePhysics.ISegmentDistance | undefined =
            distances[s];
          if (distance !== undefined) {
            deepest = Math.max(deepest, -distance(local, local));
            continue;
          }
          const unturn: IAutoMovieQuaternion = inverses[s]!;
          // The probe in the hull's frame: `unturn * (local - position)`.
          const vx: number = lx - shape.transform.position.x;
          const vy: number = ly - shape.transform.position.y;
          const vz: number = lz - shape.transform.position.z;
          const ux: number = 2 * (unturn.y * vz - unturn.z * vy);
          const uy: number = 2 * (unturn.z * vx - unturn.x * vz);
          const uz: number = 2 * (unturn.x * vy - unturn.y * vx);
          const px: number = vx + unturn.w * ux + (unturn.y * uz - unturn.z * uy);
          const py: number = vy + unturn.w * uy + (unturn.z * ux - unturn.x * uz);
          const pz: number = vz + unturn.w * uz + (unturn.x * uy - unturn.y * ux);
          let inside: number = Infinity;
          for (const face of hulls[s]!) {
            inside = Math.min(
              inside,
              face.offset -
                (face.normal.x * px + face.normal.y * py + face.normal.z * pz),
            );
            if (inside <= deepest) break;
          }
          if (inside !== Infinity) deepest = Math.max(deepest, inside);
        }
        out[k] = deepest;
        if (room !== undefined) room[k] = roomy;
      }
      return out;
    };
  };
}

/* A shape only refuses at the probe that reaches it, after the sphere gate. */
function prepareDistance(
  shape: IAutoMoviePhysicalShape,
): AutoMovieEnginePhysics.ISegmentDistance {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(
      IDENTITY,
    );
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

/*
 * A placed sphere with its certified lower squared distance for outside probes.
 */
interface IProbeBall extends IAutoMovieMotionHumanColliders.IBall {
  /*
   * Infinity where the ordinary square root does not certify the radius.
   */
  outsideSquared: number;
}

/*
 * The identity frame a shape's distance is read in.
 */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
