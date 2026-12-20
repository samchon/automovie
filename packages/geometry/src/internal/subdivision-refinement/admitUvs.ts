import type { IAutoMovieSubdivisionCage } from "@automovie/interface";

import type { IAdmitUvsResult } from "./IAdmitUvsResult";

/*
 * The cage's UVs and corner UV indices, or both `null`, after their checks.
 */
export function admitUvs(
  cage: IAutoMovieSubdivisionCage,
  faceVertices: readonly number[],
): IAdmitUvsResult {
  if (cage.uvs === undefined && cage.uvFaces === undefined)
    return { uvs: null, cornerUvs: null };
  if (cage.uvs === undefined || cage.uvFaces === undefined)
    throw new Error("subdivision cage uvs and uvFaces must be given together");
  const uvs: number[] = cage.uvs.slice();
  if (uvs.length % 2 !== 0)
    throw new Error("subdivision cage uvs must hold u, v pairs");
  const uvCount: number = uvs.length / 2;
  if (cage.uvFaces.length !== cage.faces.length)
    throw new Error("subdivision cage uvFaces must hold one row per face");
  const cornerUvs: number[] = [];
  for (const [f, row] of cage.uvFaces.entries()) {
    if (row.length !== cage.faces[f]!.length)
      throw new Error(
        `subdivision cage uvFaces[${f}] must name one UV per corner`,
      );
    for (const [k, t] of row.entries()) {
      if (t < 0 || t >= uvCount)
        throw new Error(
          `subdivision cage uvFaces[${f}][${k}] must index a cage UV`,
        );
      cornerUvs.push(t);
    }
  }
  const owners: number[] = new Array<number>(uvCount).fill(-1);
  cornerUvs.forEach((t: number, c: number): void => {
    if (owners[t] !== -1 && owners[t] !== faceVertices[c])
      throw new Error(
        `subdivision cage uv ${t} is used by vertices ${owners[t]} and ${faceVertices[c]}`,
      );
    owners[t] = faceVertices[c]!;
  });
  owners.forEach((owner: number, t: number): void => {
    if (owner === -1)
      throw new Error(`subdivision cage uv ${t} is used by no face corner`);
  });
  return { uvs, cornerUvs };
}
