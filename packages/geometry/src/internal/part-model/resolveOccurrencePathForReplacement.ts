import type {
  IAutoMovieCompilerQueryContext,
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { partSpaceRepeatCount } from "./partSpaceRepeatCount";

type Space = IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace>;
type Repeat = IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace.IChildRepeat>;

interface ISelection {
  member(repeat: Repeat, ordinal: number): string | undefined;
  indexOf(entries: readonly { readonly name: string }[], name: string): number;
}

/**
 * Resolve a staged replacement to its literal occurrence path.
 *
 * Read selections from the outside in, following keyed replacement spaces
 * before resolving a terminal place copy. Preserve literal member names.
 */
export function resolveOccurrencePathForReplacement(
  replaces: IAutoMovieStagingBody.IPlacement,
  expand: (repeat: Repeat) => { readonly keys: readonly string[] },
  space?: Space,
  selection?: ISelection,
): readonly string[] {
  const { path, iterations } = replaces;
  if (iterations.length === 0 || space === undefined) return path;
  const resolved: string[] = [];
  let current: Space = space;
  let iterIdx: number = 0;
  for (let i: number = 0; i < path.length; ++i) {
    const seg: string = path[i]!;
    resolved.push(seg);
    const children = current.children;
    const child = children?.[indexOf(children, seg)];
    if (child === undefined) {
      // A keyed place consumes the last selection. An explicitly named
      // copy already has its key in the remaining path.
      if (i + 1 === path.length && iterIdx + 1 === iterations.length) {
        const copies = current.places[indexOf(current.places, seg)]?.use.copies;
        const copy = copies?.[iterations[iterIdx]!];
        if (copy) resolved.push(copy.key);
      }
      for (let j: number = i + 1; j < path.length; ++j) resolved.push(path[j]!);
      break;
    }
    if ("repeat" in child && child.repeat !== undefined) {
      if (iterIdx < iterations.length) {
        const index: number = iterations[iterIdx++]!;
        const key: string | undefined = selection
          ? selection.member(child.repeat, index)
          : directMember(child.repeat, index);
        if (key !== undefined) {
          resolved.push(key);
          if (path[i + 1] === key && i + 2 < path.length) ++i;
          const override = child.repeat.byKey && Object.hasOwn(child.repeat.byKey, key)
            ? child.repeat.byKey[key] : undefined;
          current = override?.space ?? child.space;
          continue;
        }
      }
      // If `path` already included the literal member key as `path[i + 1]`, follow it directly.
      const nextSeg: string | undefined = path[i + 1];
      if (nextSeg !== undefined) {
        resolved.push(nextSeg);
        ++i;
        const override = child.repeat.byKey && Object.hasOwn(child.repeat.byKey, nextSeg)
          ? child.repeat.byKey[nextSeg] : undefined;
        current = override?.space ?? child.space;
        continue;
      }
    }
    current = child.space;
  }
  return resolved;

  function indexOf(entries: readonly { readonly name: string }[], name: string): number {
    return selection ? selection.indexOf(entries, name) : entries.findIndex((entry) => entry.name === name);
  }

  function directMember(repeat: Repeat, index: number): string | undefined {
    if (repeat.keys !== undefined) return expand(repeat).keys[index];
    return Number.isSafeInteger(index) && index >= 0 && index < partSpaceRepeatCount(repeat)
      ? `${repeat.keyPrefix ?? ""}${index}`
      : undefined;
  }
}
