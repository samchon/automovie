import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRigSymmetryMap,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyImage } from "./IBodyImage";
import { linkFrame } from "./linkFrame";
import { mapDirection } from "./mapDirection";

/** Metres by which a map may miss the origin of the root and still count as through it. */
const THROUGH: number = AutoMovieGeometryMath.pow(2, -20);

/**
 * Show a body through a symmetry of its rig, or give `null` when its curves have no image.
 *
 * With `M` for the map, the image of link `l` stands at `M Z(l)` where its own frame at the
 * value 0 of every coordinate is `Z(l')`. What lies between both is the same in every pose
 * when each value is taken over with its factor. A map beside the origin of the root moves
 * it by its attitude, which is no cubic, and a value with an offset has no image at 0.
 *
 * @param side The mirror of the frames, which shows a body without a symmetry.
 */
export function imageBody(
  rig: IAutoMovieResolvedRig,
  symmetry: number,
  hand: 1 | -1,
  side: IAutoMovieQuaternion,
): IBodyImage | null {
  const { inverse, multiply, rotateVector, identity } = AutoMovieGeometryQuaternion;
  const nothing: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  if (symmetry < 0 && hand > 0)
    return {
      symmetry, links: Int32Array.from(rig.links.keys()), coordinates: Int32Array.from(rig.coordinates.keys()),
      factors: new Float64Array(rig.coordinates.length).fill(1), back: identity(),
      turns: rig.links.map(() => identity()), origins: rig.links.map(() => nothing),
    };
  // Only the root of a body without a symmetry has an image. It is its own.
  if (symmetry < 0)
    return {
      symmetry, links: Int32Array.of(0), coordinates: new Int32Array(0), factors: new Float64Array(0),
      back: inverse(side), turns: [side], origins: [nothing],
    };

  const { links, coordinates, factors, offsets } = rig.symmetries[symmetry]!;
  const { map } = rig.rig.symmetries![symmetry]!;
  if (
    beside(map) > THROUGH ||
    offsets.some((offset: number): boolean => offset !== 0) ||
    factors.some((
    factor: number,
  ): boolean => Math.abs(factor) !== 1)
  )
    return null;
  const turn: IAutoMovieQuaternion = map.type === "mirror"
    ? { ...map.normal, w: 0 }
    : AutoMovieGeometryQuaternion.prepareAxisAngle(map.axis)(map.angle);
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig,
    want: {},
    pose: {
      body: 0,
      root: { position: nothing, rotation: identity() },
      values: new Float64Array(rig.coordinates.length),
      velocity: null,
      rates: null,
    },
  });
  if (!swept.success) return null;
  const { frames } = swept.value;
  const turns: IAutoMovieQuaternion[] = [];
  const origins: IAutoMovieVector3[] = [];
  for (const link of rig.links.keys()) {
    const own: IAutoMovieRigidTransform = linkFrame(frames, link);
    const other: IAutoMovieRigidTransform = linkFrame(frames, links[link]!);
    const into: IAutoMovieQuaternion = inverse(other.rotation);
    turns.push(multiply(multiply(into, turn), own.rotation));
    origins.push(
      rotateVector(
        into,
        AutoMovieGeometryVector3.subtract(
          mapDirection(hand, turn, own.position),
          other.position,
        ),
      ),
    );
  }
  return {
    symmetry,
    links,
    coordinates,
    factors,
    back: inverse(turn),
    turns,
    origins,
  };
}

/** Distance of the plane or the axis of a map from the origin of the root, metres. */
function beside(map: IAutoMovieRigSymmetryMap): number {
  const { addScaled, dot, length } = AutoMovieGeometryVector3;
  return map.type === "mirror"
    ? Math.abs(dot(map.point, map.normal))
    : length(addScaled(map.point, map.axis, -dot(map.point, map.axis)));
}
