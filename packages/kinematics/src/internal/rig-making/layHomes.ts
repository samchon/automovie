import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";

const DEGREE: number = Math.PI / 180;

/**
 * Let each joint count its only coordinate from the zero of its declaration.
 *
 * The products of a model place every link at rest and count from there. A declaration may
 * rest at another value than 0. Its ranges, couplings and motions are then stated in its own
 * numbers, so the frame of the joint goes back to the declared zero and the joint rests at the
 * declared value. The place at rest stays the same.
 */
export function layHomes(
  joints: readonly IAutoMovieRigJoint[],
  homes: IModelSource["homes"],
): readonly IAutoMovieRigJoint[] {
  if (homes === undefined) return joints;
  let placed: IAutoMovieRigJoint[] | undefined;
  for (let i = 0; i < joints.length; ++i) {
    const joint = joints[i]!;
    const home: number = Object.hasOwn(homes, joint.id) ? homes[joint.id]! : 0;
    if (home === 0 || joint.motion.type !== "axes" || joint.motion.axes.length !== 1)
      continue;
    const axis: IAutoMovieRigAxis = joint.motion.axes[0]!;
    placed ??= joints.slice();
    placed[i] = {
      ...joint,
      frame: AutoMovieGeometryRigidTransform.prepareCompose(joint.frame)(
        moved(axis, -home),
      ),
      motion: {
        type: "axes",
        axes: [{
          ...axis,
          range: axis.range === null
            ? null
            : { least: axis.range.least + home, most: axis.range.most + home },
          rest: axis.rest + home,
        }],
      },
    };
  }
  return placed ?? joints;
}

/** Where one axis brings its link from the frame of the joint. */
function moved(
  { motion, direction }: IAutoMovieRigAxis,
  value: number,
): IAutoMovieRigidTransform {
  return motion === "turn"
    ? {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector(
          AutoMovieGeometryVector3.scale(direction, value * DEGREE),
        ),
      }
    : {
        position: AutoMovieGeometryVector3.scale(direction, value),
        rotation: AutoMovieGeometryQuaternion.identity(),
      };
}
