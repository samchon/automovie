import { loftFaceMargin } from "./loftFaceMargin";

/**
 * Faces of a contour that lie turned over against the normals of their
 * vertices. A quad counts when it holds a turned triangle whichever way it splits.
 */
export function findTurnedLoftFaces({ positions, normals, faces }: {
  readonly positions: readonly number[];
  readonly normals: readonly number[];
  readonly faces: readonly (readonly number[])[];
}): readonly (readonly number[])[] {
  return faces.filter((face) => loftFaceMargin(positions, normals, face) <= 0);
}
