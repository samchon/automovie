import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionContactFreedom as Freedom,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IContactMotions } from "./IContactMotions";

/**
 * Read a declared contact freedom on a working surface of a hand or a foot,
 * null for a freedom that no law covers.
 */
export function contactMotions(freedom: Freedom, material: Frame): IContactMotions | null {
  if (freedom.type === "fixed") return { motions: [], bias: 0, axis: { x: 0, y: 1, z: 0 } };
  let axis: Vector;
  let from: number = -180;
  let to: number = 180;
  let bias: number = 0;
  if (freedom.type === "sphere" && !freedom.round) axis = freedom.normal;
  else if (freedom.type === "cylinder" && !freedom.slide) axis = freedom.axis;
  else if (freedom.type === "slab" && !freedom.of) {
    axis = freedom.normal;
    if (freedom.turn) ({ from, to } = freedom.turn);
    bias = freedom.bias ?? Math.min(Math.max(0, from), to);
  } else return null;
  if (from > to || bias < from || bias > to || V.length(axis) <= 0) return null;
  axis = V.normalize(axis);
  return { axis, bias, motions: from < to ? [{
    type: "turn", axis: Q.rotateVector(material.rotation, axis), point: material.position,
    least: bias - to, most: bias - from,
  }] : [] };
}
