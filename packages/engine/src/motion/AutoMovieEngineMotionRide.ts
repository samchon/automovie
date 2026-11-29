import type {
  IAutoMovieMotionRide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/**
 * Bases carried by moving sites, for any carried entity: a rider, a driver, a
 * passenger, an animal on a trailer, a load on a bed.
 */
export namespace AutoMovieEngineMotionRide {
  /**
   * The carried base at one film second: the root on the site, and the lean the
   * site's acceleration asks for.
   *
   * The root is the site's frame composed with `offset`, so it rides the site
   * exactly. A body standing or sitting on a support that accelerates
   * horizontally by `a_h` keeps its centre of mass over the support only by
   * inclining by the inverted pendulum's balance angle `atan(|a_h| / g)` into
   * the acceleration (the d'Alembert force `-m a_h` balancing gravity's
   * moment); the lean is that angle times `share`, about the world horizontal
   * axis `up × a_h`. The vertical part of the acceleration changes the load,
   * not the angle, and is left out. A pure function of its input.
   *
   * @param props The site's sample, the root's offset on it, the response share
   *   and gravity.
   * @returns The carried root, the lean rotation and its angle.
   */
  export function base(
    props: IAutoMovieMotionRide.IBase,
  ): IAutoMovieMotionRide.IResult {
    const site: IAutoMovieRigidTransform = props.site.transform;
    const root: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        site.position,
        AutoMovieEngineQuaternion.rotateVector(
          site.rotation,
          props.offset.position,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        site.rotation,
        props.offset.rotation,
      ),
    };
    const horizontal: IAutoMovieVector3 = {
      x: props.site.acceleration.x,
      y: 0,
      z: props.site.acceleration.z,
    };
    const magnitude: number = AutoMovieEngineVector3.length(horizontal);
    if (magnitude === 0 || props.share === 0)
      return { root, lean: IDENTITY, angle: 0 };
    const angle: number =
      (props.share * Math.atan(magnitude / props.gravity) * 180) / Math.PI;
    // up × a_h tips +Y toward a_h by the right-hand rule.
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      { x: 0, y: 1, z: 0 },
      horizontal,
    );
    return {
      root,
      lean: AutoMovieEngineQuaternion.fromAxisAngle(axis, angle),
      angle,
    };
  }
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
