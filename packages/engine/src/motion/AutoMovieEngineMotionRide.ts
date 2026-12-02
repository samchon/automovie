import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionRide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/**
 * Place a carried base on a moving site and compute its balance lean.
 */
export namespace AutoMovieEngineMotionRide {
  /**
   * Prepare a root at a fixed pose in the site's frame.
   *
   * The world root composes the site frame with the seat-relative offset.
   * This is Drake's `RigidTransform::operator*` at `a09e1934c7ef` in
   * `math/rigid_transform.h`.
   *
   * The lean tips world up toward the site's horizontal acceleration
   * `a_h` by the inverted pendulum angle `share * atan(|a_h| / gravity)`.
   * Apply the lean separately to the carried body.
   *
   * @param props Site-relative offset in metres, response share and gravity in
   *   metres per second squared.
   * @returns A reader of the site's world frame and acceleration at one
   *   second on its source clock. The lean angle is in degrees.
   */
  export function prepareBase(
    props: Omit<IAutoMovieMotionRide.IBase, "site">,
  ): (site: IAutoMovieMotionFrameSample) => IAutoMovieMotionRide.IResult {
    const { share, gravity } = props;
    const position: IAutoMovieVector3 = { ...props.offset.position };
    const rotation: IAutoMovieQuaternion = { ...props.offset.rotation };
    const balance: ReturnType<typeof prepareBalance> = prepareBalance(
      share,
      gravity,
    );
    return (
      site: IAutoMovieMotionFrameSample,
    ): IAutoMovieMotionRide.IResult => {
      const frame: IAutoMovieRigidTransform = site.transform;
      const root: IAutoMovieRigidTransform = {
        position: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            position,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          rotation,
        ),
      };
      return balance(root, site.acceleration);
    };
  }
}

/** Prepare the world balance rotation from a site's horizontal acceleration. */
function prepareBalance(
  share: number,
  gravity: number,
): (
  root: IAutoMovieRigidTransform,
  acceleration: IAutoMovieVector3,
) => IAutoMovieMotionRide.IResult {
  function level(root: IAutoMovieRigidTransform): IAutoMovieMotionRide.IResult {
    return { root, lean: AutoMovieEngineQuaternion.identity(), angle: 0 };
  }
  if (share === 0) return level;
  return (
    root: IAutoMovieRigidTransform,
    { x, z }: IAutoMovieVector3,
  ): IAutoMovieMotionRide.IResult => {
    const axis: IAutoMovieVector3 = { x: z, y: 0, z: -x };
    const magnitude: number = AutoMovieEngineVector3.length(axis);
    if (magnitude === 0) return level(root);
    const angle: number =
      (share * Math.atan(magnitude / gravity) * 180) / Math.PI;
    return {
      root,
      lean: AutoMovieEngineQuaternion.prepareAxisAngle(axis)(angle),
      angle,
    };
  };
}
