import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContactSides } from "./IContactSides";
import type { IStatedDirection } from "./IStatedDirection";

/**
 * Find the joint before an end whose turn is stated, seen from the end in the axes of its ground.
 *
 * A level foot keeps its ankle over one point of the ground, and a level gripper its wrist. The
 * chain then cannot stretch out as far as the end, so it has to reach that joint instead.
 *
 * @param rig The rig of the end.
 * @param directions What the relation states for its six directions.
 * @param faces Whether two surfaces meet, so that frame `b` is read after half a turn about its `+X`.
 * @param yaw Turn about the normal of the ground that the relation reads where that turn rests, radians.
 * @returns `null` where a turn of the end stays free, or where no joint lies before the last one.
 */
export function findLastBearing(
  { rig, links }: IAutoMovieResolvedRig,
  { tip, chain, first }: IContactSides,
  directions: readonly IStatedDirection[],
  faces: boolean,
  yaw: number,
): ILastBearing | null {
  const [x, y, z] = directions.slice(
    3,
  ) as [IStatedDirection, IStatedDirection, IStatedDirection];
  if (!isStated(x) || !isStated(z) || (!isStated(y) &&
    y.type !== "rested"))
    return null;

  // Up to the nearest joint that can move, all links stand still against the end.
  let link: number = tip.link;
  let end: IAutoMovieRigidTransform = tip.transform;
  while (link !== chain.from && links[link]!.count === 0) {
    const { joint, parent } = links[link]!;
    end =
      AutoMovieGeometryRigidTransform.prepareCompose(rig.joints![joint]!.frame)(end);
    link = parent;
  }
  if (link === chain.from || link === chain.links[0]) return null;

  // The turn that is stated is that of frame `b` in frame `a`. With a turn that rests, the rest leans after it.
  const stated: IAutoMovieQuaternion = isStated(y)
    ? turnOf(x.least!, y.least!, z.least!)
    : AutoMovieGeometryQuaternion.multiply(
        turnOf(x.least!, 0, z.least!),
        turnOf(0, AutoMovieGeometryMath.degrees(yaw), 0),
      );
  const flipped: IAutoMovieQuaternion = faces ? HALF : NONE;
  const turn: IAutoMovieQuaternion = first
    ? AutoMovieGeometryQuaternion.multiply(
        flipped,
        AutoMovieGeometryQuaternion.inverse(stated),
      )
    : AutoMovieGeometryQuaternion.multiply(
        stated,
        AutoMovieGeometryQuaternion.inverse(flipped),
      );
  return {
    link,
    offset: AutoMovieGeometryQuaternion.rotateVector(
      turn,
      AutoMovieGeometryRigidTransform.inverse(end).position,
    ),
  };
}

/** Whether a direction has one value. */
const isStated = ({ least, most }: IStatedDirection): boolean => least !== null &&
  least === most;

/** The attitude with these components of its rotation vector, degrees. */
function turnOf(x: number, y: number, z: number): IAutoMovieQuaternion {
  const out: Float64Array = new Float64Array(4);
  const [a, b, c] = [x, y, z].map((angle) =>
    AutoMovieGeometryMath.radians(angle),
  ) as [number, number, number];
  AutoMovieGeometryRotationVectorOperations.turnOfVector(a, b, c, out, 0);
  return { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! };
}

const NONE: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Half a turn about `+X`, by which two surfaces face each other. */
const HALF: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

/** The joint before an end. */
interface ILastBearing {
  /** Number of the link that turns in it. Its origin is the joint. */
  readonly link: number;

  /** From the end to the joint, metres in the axes of the ground. */
  readonly offset: IAutoMovieVector3;
}
