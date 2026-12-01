import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  samplePoseVelocityMotionSampling,
} from "./samplePoseVelocityMotionSampling";
import { AutoMovieEngineMotionSampling } from "../AutoMovieEngineMotionSampling";

/*
 * Bind the world translation and rotation of a rigid cut. Bollo's GDC 2018
 * inertialization decays the captured offset against the live target. Godot's
 * AnimationNodeStateMachinePlayback likewise binds duration and curve before
 * sampling progress (scene/animation/animation_node_state_machine.cpp).
 */
export function prepareInertialTransformMotionSampling(
  source: readonly [before: IAutoMovieTransform, cut: IAutoMovieTransform],
  target: readonly [cut: IAutoMovieTransform, after: IAutoMovieTransform],
  step: number,
  duration: number,
  through: boolean,
): (elapsed: number, frame: IAutoMovieTransform) => IAutoMovieTransform {
  const [earlier, from] = source;
  const [to, later] = target;
  const x: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    from.translation,
    to.translation,
  );
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(from.translation, earlier.translation),
      AutoMovieEngineVector3.subtract(later.translation, to.translation),
    ),
    1 / step,
  );
  const rotation: (elapsed: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion =
    prepareInertialTransformMotionSampling.rotation(
      [earlier.rotation, from.rotation],
      [to.rotation, later.rotation],
      step,
      duration,
      through,
    );
  return (
    elapsed: number,
    frame: IAutoMovieTransform,
  ): IAutoMovieTransform => ({
    translation: AutoMovieEngineVector3.add(
      frame.translation,
      decay(x, v, duration, elapsed, through),
    ),
    rotation: rotation(elapsed, frame.rotation),
    scale: { ...frame.scale },
  });
}

export namespace prepareInertialTransformMotionSampling {
  /*
   * Prepare a single world or parent-local angular offset from one-sided samples.
   * All four quaternion samples use the same coordinate convention.
   */
  export function rotation(
    source: readonly [before: IAutoMovieQuaternion, cut: IAutoMovieQuaternion],
    target: readonly [cut: IAutoMovieQuaternion, after: IAutoMovieQuaternion],
    step: number,
    duration: number,
    through: boolean,
  ): (elapsed: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
    if (step <= 0) throw new RangeError("Inertialization needs a positive step");
    if (duration <= 0)
      throw new RangeError("Inertialization needs a positive duration");
    const [earlier, from] = source;
    const [to, later] = target;
    const x: IAutoMovieVector3 = rotationVector(to, from);
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        rotationVector(earlier, from),
        rotationVector(to, later),
      ),
      1 / step,
    );
    return (
      elapsed: number,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const turn: IAutoMovieVector3 = decay(x, v, duration, elapsed, through);
      const angle: number = AutoMovieEngineVector3.length(turn);
      const offset: IAutoMovieQuaternion =
        angle < 1e-12
          ? AutoMovieEngineQuaternion.identity()
          : AutoMovieEngineQuaternion.fromAxisAngle(
              AutoMovieEngineVector3.scale(turn, 1 / angle),
              (angle * 180) / Math.PI,
            );
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(offset, rotation),
      );
    };
  }
}

function rotationVector(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return samplePoseVelocityMotionSampling.rotationVector(
    AutoMovieEngineQuaternion.multiply(
      to,
      AutoMovieEngineQuaternion.inverse(from),
    ),
  );
}

function decay(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  elapsed: number,
  through: boolean,
): IAutoMovieVector3 {
  return {
    x: AutoMovieEngineMotionSampling.inertializeOffset(x.x, v.x, duration, elapsed, through).value,
    y: AutoMovieEngineMotionSampling.inertializeOffset(x.y, v.y, duration, elapsed, through).value,
    z: AutoMovieEngineMotionSampling.inertializeOffset(x.z, v.z, duration, elapsed, through).value,
  };
}
