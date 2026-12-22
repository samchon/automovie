import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { laySole } from "./laySole";

/** Where a sole stands that entered in a plant on the ground, with the surface under it. */
export function plantedSole(
  support: Extract<Reader.IContact["support"], { kind: "ground" }>,
  sole: Frame,
): { readonly ground: Frame; readonly sole: Frame } {
  const ground: Frame = support.frame ??
    { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: Q.identity() };
  return { ground, sole: laySole(ground, sole, support.point && Rigid.preparePoint(ground)(support.point)) };
}
