import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FOOT_BEARING } from "./FOOT_BEARING";

/**
 * The world points at which a contact bears, which span the support of the body.
 *
 * The solve and the audit both read them here, so they judge one support. A patch
 * or a point that the contact states counts first. A foot that keeps its place on
 * a level surface bears on the part of its sole that is down. Any other contact
 * bears at the one point that touches.
 *
 * @param props.frame What the contact bears on, null where it is not known. The
 *   lowest point of the sole then stands for its height.
 * @param props.point The world point of the part that touches.
 * @param props.sole The world points of the sole, null for a part without one.
 */
export function bearingPoints(props: {
  readonly contact: Pick<Reader.IContact, "kind" | "material" | "part" | "support">;
  readonly frame: Frame | null;
  readonly point: Vector | null | undefined;
  readonly sole: readonly Vector[] | null;
}): Vector[] {
  const { contact: { kind, material, part, support }, frame, point, sole } = props;
  const stated: readonly Vector[] | null = material ? material.patch?.length ? material.patch : [material.point]
    : support.kind === "ground" && support.point ? [support.point] : null;
  if (stated && frame) return stated.map(Rigid.preparePoint(frame));
  if (sole?.length && (kind === "plant" || kind === "pivot") && (part === "leftFoot" || part === "rightFoot") &&
      (!frame || (!frame.rotation.x && !frame.rotation.z))) {
    const floor: number = frame ? frame.position.y : sole.reduce((least, { y }) => Math.min(least, y), Infinity);
    const down: Vector[] = [];
    for (const { x, y, z } of sole) if (Math.abs(y - floor) <= FOOT_BEARING) down.push({ x, y: floor, z });
    if (down.length) return down;
  }
  return point ? [point] : [];
}
