import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Every distinct hull edge once, as its two corner points.
 *
 * Edges follow the order the face loops first walk them.
 */
export function physicalHullEdges(
  hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "faces">,
): [IAutoMovieVector3, IAutoMovieVector3][] {
  const segments: [IAutoMovieVector3, IAutoMovieVector3][] = [];
  const ids: Map<IAutoMovieVector3, number> = new Map();
  let nextId: number = 0;
  const seen: Set<number> = new Set();
  const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = hull.faces;
  for (let f: number = 0; f < faces.length; ++f) {
    const loop: readonly IAutoMovieVector3[] = faces[f]!.loop;
    const len: number = loop.length;
    for (let at: number = 0; at < len; ++at) {
      const from: IAutoMovieVector3 = loop[at]!;
      const to: IAutoMovieVector3 = loop[at + 1 < len ? at + 1 : 0]!;
      let a: number | undefined = ids.get(from);
      if (a === undefined) {
        a = nextId++;
        ids.set(from, a);
      }
      let b: number | undefined = ids.get(to);
      if (b === undefined) {
        b = nextId++;
        ids.set(to, b);
      }
      const lo: number = a < b ? a : b;
      const hi: number = a < b ? b : a;
      const key: number = hi * 0x1000000 + lo;
      if (seen.has(key)) continue;
      seen.add(key);
      segments.push([from, to]);
    }
  }
  return segments;
}
