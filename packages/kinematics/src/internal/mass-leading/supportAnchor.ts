import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import type { IMoving } from "../frame-moving/IMoving";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";

/** The site of a body and the frame that fixes some of its coordinates. */
interface ISupport {
  readonly own: IAutoMovieResolvedFrameFixed;
  readonly anchor: IAutoMovieResolvedFrame;
  /** Distance between the sites, metres, or null when a translation is free. */
  readonly separation: number | null;
  readonly read: (own: IMoving, anchor: IMoving) => {
    readonly position: Vector;
    readonly velocity: Vector;
    readonly holds: (direction: Vector) => boolean;
  };
}

/**
 * Read a support in world axes. The relation measures its second frame in its
 * first. Its offset therefore follows the rotation of the first frame even
 * when that is the site on the moving body.
 */
export function supportAnchor(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): ISupport | null {
  const [a, b] = staging.statements[relation]!.frames;
  if (!a || !b) return null;
  const first = a.type === "fixed" && a.body === body;
  const [own, anchor] = first ? [a, b] : [b, a];
  if (own.type !== "fixed" || own.body !== body || own.link < 0 || ownersOfFrame(anchor).includes(body))
    return null;
  const hold = holdOf(staging, relation);
  const shift = { x: 0, y: 0, z: 0 };
  const open: Vector[] = [];
  for (const name of ["x", "y", "z"] as const) {
    const one = hold[name];
    if (one === undefined) continue;
    if (one.type === "held" && typeof one.value === "number")
      shift[name] = first ? -one.value : one.value;
    else open.push({ x: 0, y: 0, z: 0, [name]: 1 });
  }
  return {
    own,
    anchor,
    separation: open.length ? null : V.length(shift),
    read: (site, bearer) => {
      const frame = first ? site : bearer;
      const rotate = (vector: Vector): Vector =>
        AutoMovieGeometryQuaternion.rotateVector(frame.at.rotation, vector);
      const arm: Vector = rotate(shift);
      return {
        position: V.add(bearer.at.position, arm),
        velocity: speedOfPoint({ linear: bearer.velocity.linear, angular: frame.velocity.angular }, arm),
        // A projection onto a free axis leaves the requested direction open.
        holds: (direction) => open.every((axis) => Math.abs(V.dot(direction, rotate(axis))) <= 1e-6),
      };
    },
  };
}
