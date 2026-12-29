import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";

/**
 * Resolve a staged body's `replaces` (`path` + optional `iterations` repeat indices) to the
 * compiled occurrence path in `placed.occurrences` (#8811).
 *
 * When `iterations` is empty, matches `path` directly. When `iterations` is nonempty, walks
 * `space` (when supplied) inserting the `iterations[k]`-th expanded repeat member key after each
 * repeated child space along `path`, falling back to matching `occ.path` directly if already expanded.
 */
export function resolveOccurrencePathForReplacement(
  replaces: IAutoMovieStagingBody.IPlacement,
  space?: IAutoMoviePartSpace,
  expanded?: Map<IAutoMoviePartSpace.IChildRepeat, readonly string[]>,
): readonly string[] {
  const { path, iterations } = replaces;
  if (iterations.length === 0 || space === undefined) return path;
  const resolved: string[] = [];
  let current: IAutoMoviePartSpace = space;
  let iterIdx: number = 0;
  for (let i: number = 0; i < path.length; ++i) {
    const seg: string = path[i]!;
    resolved.push(seg);
    const child = current.children?.find((c) => c.name === seg);
    if (child === undefined) {
      // Remaining segments address a leaf placement or nested part copy inside `current`.
      for (let j: number = i + 1; j < path.length; ++j) resolved.push(path[j]!);
      break;
    }
    if ("repeat" in child && child.repeat !== undefined) {
      if (iterIdx < iterations.length) {
        const index: number = iterations[iterIdx++]!;
        let keys = expanded?.get(child.repeat);
        if (!keys) {
          keys = AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat).keys;
          expanded?.set(child.repeat, keys);
        }
        const key: string | undefined = keys[index];
        if (key !== undefined) {
          resolved.push(key);
          const override = child.repeat.byKey?.[key];
          current = override?.space ?? child.space;
          continue;
        }
      }
      // If `path` already included the literal member key as `path[i + 1]`, follow it directly.
      const nextSeg: string | undefined = path[i + 1];
      if (nextSeg !== undefined) {
        resolved.push(nextSeg);
        ++i;
        const override = child.repeat.byKey?.[nextSeg];
        current = override?.space ?? child.space;
        continue;
      }
    }
    current = child.space;
  }
  return resolved;
}
