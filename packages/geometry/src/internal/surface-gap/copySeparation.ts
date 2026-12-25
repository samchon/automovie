import type { ISeparation } from "../shape-separation/ISeparation";

/** Copy the numbers of one separation into another record. */
export function copySeparation(
  { distance, normal, pointA, pointB, only }: ISeparation,
  out: ISeparation,
): void {
  out.distance = distance;
  out.normal.x = normal.x;
  out.normal.y = normal.y;
  out.normal.z = normal.z;
  out.pointA.x = pointA.x;
  out.pointA.y = pointA.y;
  out.pointA.z = pointA.z;
  out.pointB.x = pointB.x;
  out.pointB.y = pointB.y;
  out.pointB.z = pointB.z;
  out.only = only;
}
