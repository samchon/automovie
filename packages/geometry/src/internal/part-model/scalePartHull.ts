import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { summarizePhysicalHullFaces } from "../convex-hull/physical-hull/summarizePhysicalHullFaces";

/**
 * Uniformly scale convex hull points and face descriptors by a positive finite `factor`,
 * preserving face order, outward unit normals and vertex membership while scaling offsets,
 * face loops and tolerance proportionally.
 */
export function scalePartHull(
  points: readonly IAutoMovieVector3[],
  source: IAutoMoviePhysicalHullFaces.IHull | undefined,
  factor: number,
): {
  readonly points: IAutoMovieVector3[];
  readonly hull?: IAutoMoviePhysicalHullFaces.IHull;
} {
  const scaleVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: v.x * factor,
    y: v.y * factor,
    z: v.z * factor,
  });
  const scaledPoints: IAutoMovieVector3[] = points.map(scaleVec);
  if (!source) return { points: scaledPoints };

  const vertexRefs: Set<IAutoMovieVector3> = new Set(source.vertices);
  let used: boolean[] = points.map((p: IAutoMovieVector3): boolean =>
    vertexRefs.has(p),
  );
  if (!used.some(Boolean) && source.vertices.length > 0) {
    const keys: Set<string> = new Set(
      source.vertices.map((v: IAutoMovieVector3): string => `${v.x},${v.y},${v.z}`),
    );
    used = points.map((p: IAutoMovieVector3): boolean =>
      keys.has(`${p.x},${p.y},${p.z}`),
    );
  }
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = source.faces.map(
    (
      face: IAutoMoviePhysicalHullFaces.IFace,
    ): IAutoMoviePhysicalHullFaces.IFace => ({
      normal: face.normal,
      offset: face.offset * factor,
      loop: face.loop.map(scaleVec),
    }),
  );
  return {
    points: scaledPoints,
    hull: summarizePhysicalHullFaces(
      scaledPoints,
      faces,
      used,
      source.tolerance * factor,
    ),
  };
}
