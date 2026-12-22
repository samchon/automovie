import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { floorAttitude } from "../floor-descent/floorAttitude";
import type { IRig } from "../performance/retainedRigs";
import type { IBorneSeat } from "./IBorneSeat";
import type { IPosedBody } from "./IPosedBody";

const UP: Vector = { x: 0, y: 1, z: 0 };

/** Half the breadth and half the depth of an upright body, metres. */
interface IGirth {
  readonly breadth: number;
  readonly depth: number;
}

/**
 * Place a borne body upright on the floor beside its bearers.
 *
 * It comes down beneath the place where it rode, faces where its keys turn it
 * and moves away from the bearers until the ellipses of the bodies are apart.
 * From one bearer it moves straight away, from two across the line between them.
 *
 * @param rode The body as it rode.
 * @returns The root of the standing body, null where a body lacks a measure.
 */
export function settleBorne(rode: IPosedBody, seats: readonly IBorneSeat[]): Frame | null {
  const hips = rode.bones[Index.hips];
  const own: IGirth | null = girth(rode.rig);
  const [first, second] = seats;
  if (!hips || !own || !first) return null;
  const headings: IAutoMovieQuaternion[] = seats.map(({ key, bearer }) => floorAttitude(bearer.root.rotation, key.turn, 0, 0));
  const rotation: IAutoMovieQuaternion = second ? Q.prepareSlerp(headings[0]!, headings[1]!)(0.5) : headings[0]!;
  const under: Vector = { ...Rigid.preparePoint(rode.root)(hips.worldPosition), y: first.bearer.root.position.y };
  const ahead: Vector = level(Q.rotateVector(first.bearer.root.rotation, { x: 0, y: 0, z: 1 }));
  const others: { readonly offset: Vector; readonly rotation: IAutoMovieQuaternion; readonly size: IGirth }[] = [];
  for (const { bearer } of seats) {
    const size: IGirth | null = girth(bearer.rig);
    if (!size) return null;
    others.push({ offset: level(V.subtract(under, bearer.root.position)), rotation: bearer.root.rotation, size });
  }
  /** How far the body still has to go along a direction until it is clear of every bearer. */
  const lack = (along: Vector, offsets = others): number => Math.max(0, ...offsets.map((other) =>
    extent(other.size, other.rotation, along) + extent(own, rotation, along) - V.dot(other.offset, along)));
  let way: Vector = direction(others[0]!.offset, ahead);
  if (second) {
    if (others.every((other) => lack(direction(other.offset, ahead), [other]) === 0)) return { position: under, rotation };
    const across: Vector = direction(V.cross(UP, V.subtract(others[0]!.offset, others[1]!.offset)), ahead);
    way = V.dot(across, others[0]!.offset) < 0 ? V.scale(across, -1) : across;
  }
  return { position: V.addScaled(under, way, lack(way)), rotation };
}

/** The outline of a body seen from above: the wider of its chest and its thighs, and the depth of its chest. */
function girth(rig: IRig): IGirth | null {
  const chest = rig.measures?.get("chestBreadth"), depth = rig.measures?.get("chestDepth");
  const hips = rig.measures?.get("hipHalfWidth"), thigh = rig.measures?.get("thighRadius");
  return chest === undefined || depth === undefined || hips === undefined || thigh === undefined ? null
    : { breadth: Math.max(chest / 2, hips + thigh), depth: depth / 2 };
}

/** The support of an ellipse along a level direction. */
function extent({ breadth, depth }: IGirth, rotation: IAutoMovieQuaternion, along: Vector): number {
  const local: Vector = Q.rotateVector(Q.inverse(rotation), along);
  return Math.hypot(breadth * local.x, depth * local.z);
}

function level({ x, z }: Vector): Vector {
  return { x, y: 0, z };
}

/** The unit direction of a vector, or another where it has none. */
function direction(vector: Vector, otherwise: Vector): Vector {
  const length: number = V.length(vector);
  return length > 0 ? V.scale(vector, 1 / length) : otherwise;
}
