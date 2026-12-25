import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieRigLooseMatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WORLD } from "../frame-moving/WORLD";
import { speedOfPoint } from "../frame-moving/speedOfPoint";

/**
 * Place the points of a loose part on the root of its body in the shape in which its rig lets it begin.
 *
 * Each point turns with the body about its root, so a part that turns is not torn.

 */
export function restOnRoot(
  { rest: shape, begin }: Pick<IAutoMovieRigLooseMatter, "rest" | "begin">,
  { root, velocity }: Pick<IAutoMovieResolvedPose.IBody, "root" | "velocity">,
): IRestOnRoot {
  const rest: Float64Array = begin?.length === shape.length ? begin : shape;
  const places: Float64Array = new Float64Array(rest.length);
  const speeds: Float64Array = new Float64Array(rest.length);
  for (let at: number = 0; at < rest.length; at += 3) {
    const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      root.rotation,
      { x: rest[at]!, y: rest[at + 1]!, z: rest[at + 2]! },
    );
    const place: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      root.position,
      arm,
    );
    const speed: IAutoMovieVector3 = speedOfPoint(
      velocity ?? WORLD.velocity,
      arm,
    );
    places.set([place.x, place.y, place.z], at);
    speeds.set([speed.x, speed.y, speed.z], at);
  }
  return { places, speeds };
}

/** Three numbers for each point, in the world. */
interface IRestOnRoot {
  /** Metres. */
  readonly places: Float64Array;

  /** Metres per second. */
  readonly speeds: Float64Array;
}
