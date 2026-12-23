import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalHullMass,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { physicalPrincipalAxes } from "./physicalPrincipalAxes";

export function hullFacesMass(
  hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces">,
): IAutoMoviePhysicalHullMass.IResult {
  /*
   * The volume, centroid and principal inertia of the uniform solid convex hull
   * of a point set.
   *
   * Each face is fanned into triangles and each triangle joined to the hull's
   * mean vertex, so the solid is a sum of tetrahedra. A tetrahedron's volume and
   * centroid are closed forms, and its second moments are exact under the
   * quadrature that weighs each vertex by a twentieth of the volume and the
   * centroid by four fifths. The summed second moments move to the centroid by
   * the parallel-axis theorem and are diagonalized by `physicalPrincipalAxes`.
   * @param hull The hull, built once with its shape, spanning a volume.
   * @returns The volume in cubic metres, the centroid in the points' frame, and
   * the principal moments per unit mass (square metres, ascending) with the
   * rotation from the principal frame to the points' frame.
   * When the points span no volume.
   */
  const centre: IAutoMovieVector3 = hull.centre;
  const hcx: number = centre.x;
  const hcy: number = centre.y;
  const hcz: number = centre.z;
  let volume: number = 0;
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;
  let sxx: number = 0;
  let syy: number = 0;
  let szz: number = 0;
  let sxy: number = 0;
  let sxz: number = 0;
  let syz: number = 0;

  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = hull.faces;
  for (let f: number = 0; f < faces.length; ++f) {
    const loop: readonly IAutoMovieVector3[] = faces[f]!.loop;
    const loopLen: number = loop.length;
    if (loopLen < 3) continue;
    const p0: IAutoMovieVector3 = loop[0]!;
    const ax: number = p0.x - hcx;
    const ay: number = p0.y - hcy;
    const az: number = p0.z - hcz;
    for (let index: number = 1; index + 1 < loopLen; ++index) {
      const p1: IAutoMovieVector3 = loop[index]!;
      const p2: IAutoMovieVector3 = loop[index + 1]!;
      const bx: number = p1.x - hcx;
      const by: number = p1.y - hcy;
      const bz: number = p1.z - hcz;
      const cx: number = p2.x - hcx;
      const cy: number = p2.y - hcy;
      const cz: number = p2.z - hcz;
      const v: number =
        (ax * (by * cz - bz * cy) +
          ay * (bz * cx - bx * cz) +
          az * (bx * cy - by * cx)) /
        6;
      const sx: number = ax + bx + cx;
      const sy: number = ay + by + cy;
      const sz: number = az + bz + cz;
      volume += v;
      const v4: number = v * 0.25;
      mx += sx * v4;
      my += sy * v4;
      mz += sz * v4;
      const v20: number = v * 0.05;
      sxx += v20 * (ax * ax + bx * bx + cx * cx + sx * sx);
      syy += v20 * (ay * ay + by * by + cy * cy + sy * sy);
      szz += v20 * (az * az + bz * bz + cz * cz + sz * sz);
      sxy += v20 * (ax * ay + bx * by + cx * cy + sx * sy);
      sxz += v20 * (ax * az + bx * bz + cx * cz + sx * sz);
      syz += v20 * (ay * az + by * bz + cy * cz + sy * sz);
    }
  }
  if (volume <= 0) throw new Error("A hull must span a volume");
  const invVol: number = 1 / volume;
  const ox: number = mx * invVol;
  const oy: number = my * invVol;
  const oz: number = mz * invVol;
  // Second moments about the centroid per unit mass, then the inertia tensor
  // as their trace on the diagonal less the moments themselves.
  const c00: number = sxx * invVol - ox * ox;
  const c11: number = syy * invVol - oy * oy;
  const c22: number = szz * invVol - oz * oz;
  const c01: number = sxy * invVol - ox * oy;
  const c02: number = sxz * invVol - ox * oz;
  const c12: number = syz * invVol - oy * oz;
  const trace: number = c00 + c11 + c22;
  const tensor: number[][] = [
    [trace - c00, -c01, -c02],
    [-c01, trace - c11, -c12],
    [-c02, -c12, trace - c22],
  ];
  const principal: IAutoMoviePrincipalTensorFrame =
    physicalPrincipalAxes(tensor);
  return {
    volume,
    centerOfMass: { x: hcx + ox, y: hcy + oy, z: hcz + oz },
    inertia: principal.moments,
    inertiaRotation: principal.rotation,
  };
}
