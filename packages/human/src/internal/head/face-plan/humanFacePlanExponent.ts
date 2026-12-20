import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { humanHeadArcsOf } from "../head-arcs/humanHeadArcsOf";
import { HUMAN_FACE_PLAN_NORMS } from "./HUMAN_FACE_PLAN_NORMS";

/**
 * The face plan's exponent for a person.
 *
 * @param head The person's resolved head measures.
 * @param sex The person's sex.
 * @returns The super-ellipse exponent, 1.05 to 12.
 */
export function humanFacePlanExponent(
  head: IAutoMovieHumanHeadIdentity,
  sex: AutoMovieHumanSex,
): number {
  const norm: IExponentNorm = HUMAN_FACE_PLAN_NORMS[sex === "female" ? 0 : 1];
  const scale: number = head.faceWidth / norm.zy;
  const a: number = (scale * norm.tt) / 2;
  const b: number =
    scale * Math.sqrt(norm.tsn * norm.tsn - (norm.tt / 2) ** 2);
  const target: number = humanHeadArcsOf(head, sex).subnasale / 2;

  // The quarter's arc grows with the exponent; bisect on it.
  let lo: number = 1.05;
  let hi: number = 12;
  if (target <= quarter(a, b, lo)) return lo;
  if (target >= quarter(a, b, hi)) return hi;
  for (let i: number = 0; i < 60; i++) {
    const mid: number = (lo + hi) / 2;
    if (quarter(a, b, mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * A super-ellipse quarter's arc length, by its polyline at 512 parameter
 * steps of `x = a cos(t)^(2/n), z = b sin(t)^(2/n)`.
 */
function quarter(a: number, b: number, n: number): number {
  const steps: number = 512;
  let length: number = 0;
  let px: number = a;
  let pz: number = 0;
  for (let i: number = 1; i <= steps; i++) {
    const t: number = (i / steps) * (Math.PI / 2);
    const x: number = a * AutoMovieGeometryMath.pow(Math.cos(t), 2 / n);
    const z: number = b * AutoMovieGeometryMath.pow(Math.sin(t), 2 / n);
    length += Math.hypot(x - px, z - pz);
    px = x;
    pz = z;
  }
  return length;
}

interface IExponentNorm {
  readonly tt: number;
  readonly tsn: number;
  readonly zy: number;
}
