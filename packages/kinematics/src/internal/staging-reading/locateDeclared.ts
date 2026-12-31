import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/**
 * Find the place in the declared text that a place in the read one has. An entry of a list
 * counts those before it that were left out.
 *
 * @param leftOut Places of the declared text that the read one does not have.
 */
export function locateDeclared(
  leftOut: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[],
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
): AutoMovieGeometryRigReadingOperations.ReadingPath {
  if (leftOut.length === 0) return segments;
  return locateDeclared.prepare(leftOut)(segments);
}

export namespace locateDeclared {
  /** Index `leftOut` by parent list path so repeated lookups take O(depth) instead of scanning all left-out entries. */
  export function prepare(
    leftOut: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[],
  ): (segments: AutoMovieGeometryRigReadingOperations.ReadingPath) => AutoMovieGeometryRigReadingOperations.ReadingPath {
    if (leftOut.length === 0) return (segments) => segments;
    const byParent: Map<string, number[]> = new Map<string, number[]>();
    for (let i: number = 0; i < leftOut.length; ++i) {
      const one: AutoMovieGeometryRigReadingOperations.ReadingPath = leftOut[i]!;
      if (one.length === 0) continue;
      const last: string | number = one[one.length - 1]!;
      if (typeof last !== "number") continue;
      const parentKey: string = prefixKey(one, one.length - 1);
      let list: number[] | undefined = byParent.get(parentKey);
      if (list === undefined) {
        list = [last];
        byParent.set(parentKey, list);
      } else {
        list.push(last);
      }
    }
    if (byParent.size === 0) return (segments) => segments;
    for (const list of byParent.values())
      if (list.length > 1) list.sort((a: number, b: number): number => a - b);

    return (segments: AutoMovieGeometryRigReadingOperations.ReadingPath): AutoMovieGeometryRigReadingOperations.ReadingPath => {
      const found: (string | number)[] = [];
      let key: string = "";
      for (let i: number = 0; i < segments.length; ++i) {
        let place: string | number = segments[i]!;
        if (typeof place === "number") {
          const gaps: readonly number[] | undefined = byParent.get(key);
          if (gaps !== undefined)
            for (let g: number = 0; g < gaps.length; ++g)
              if (gaps[g]! <= place) ++place;
              else break;
        }
        found.push(place);
        key += typeof place === "number"
          ? `#${place}/`
          : `s${place.length}:${place}/`;
      }
      return found;
    };
  }
}

function prefixKey(path: AutoMovieGeometryRigReadingOperations.ReadingPath, length: number): string {
  let key: string = "";
  for (let i: number = 0; i < length; ++i) {
    const segment: string | number = path[i]!;
    key += typeof segment === "number"
      ? `#${segment}/`
      : `s${segment.length}:${segment}/`;
  }
  return key;
}
