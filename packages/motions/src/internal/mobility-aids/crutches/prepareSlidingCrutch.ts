import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";
import type { ICrutchContacts } from "./ICrutchContacts";
import { UP } from "./UP";

/**
 * A crutch's frame with its tip on a point and its shaft toward another, its
 * handgrip turned toward a heading.
 *
 *   This is the frame of a crutch tilting as its tip slides along the floor.
 *
 * @param c The crutch.
 * @param forward The level heading the handgrip's axis turns to, world.
 * @returns The reader of the crutch's world frame, from the tip, world
 *   metres, and a point the shaft points to from the tip, world metres.
 */
export function prepareSlidingCrutch(
  c: ICrutchContacts,
  forward: IAutoMovieVector3,
): (
  tip: IAutoMovieVector3,
  toward: IAutoMovieVector3,
) => IAutoMovieRigidTransform {
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface({
      normal: UP,
      forward: { x: 0, y: 0, z: 1 },
    });
  return (
    tip: IAutoMovieVector3,
    toward: IAutoMovieVector3,
  ): IAutoMovieRigidTransform => {
    const rotation: IAutoMovieQuaternion = align({
      normal: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(toward, tip),
      ),
      forward,
    });
    return {
      position: AutoMovieEngineVector3.subtract(
        tip,
        AutoMovieEngineQuaternion.rotateVector(rotation, c.tip),
      ),
      rotation,
    };
  };
}
