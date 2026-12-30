import type { IAutoMoviePartSpace, IAutoMoviePartUse } from "@automovie/interface";

/**
 * Resolve the accumulated positive uniform scale factor and referenced part-model id
 * (if any) of a placed occurrence, keyed copy, or installed opening path within a space
 * declaration (#8814).
 *
 * Returns `null` when the path does not match any placed use or opening in `space`.
 */
export function resolveOccurrenceScale(
  space: IAutoMoviePartSpace,
  path: readonly string[],
  members?: ReadonlyMap<IAutoMoviePartSpace.IChildRepeat, ReadonlySet<string>>,
): resolveOccurrenceScale.IResult | null {
  return walk(space, path, 1, new Set(), members);
}

export namespace resolveOccurrenceScale {
  export interface IResult {
    /** Accumulated positive finite occurrence scale (`spaceScale * useScale`, default `1`). */
    readonly scale: number;

    /** Referenced part-model id when the matched use is a `"reference"`, otherwise `null`. */
    readonly referenceId: string | null;
  }
}

function validPositive(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 1;
}

function matchUse(
  use: IAutoMoviePartUse,
  spaceScale: number,
): resolveOccurrenceScale.IResult {
  const combined: number = spaceScale * validPositive(use.scale);
  return {
    scale: Number.isFinite(combined) && combined > 0 ? combined : 1,
    referenceId: use.part.type === "reference" ? use.part.id : null,
  };
}

function samePath(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function walk(
  space: IAutoMoviePartSpace,
  rest: readonly string[],
  spaceScale: number,
  active: Set<IAutoMoviePartSpace>,
  members: ReadonlyMap<IAutoMoviePartSpace.IChildRepeat, ReadonlySet<string>> | undefined,
): resolveOccurrenceScale.IResult | null {
  if (rest.length === 0 || active.has(space)) return null;
  active.add(space);
  try {
    if (rest.length === 1) {
      const target: string = rest[0]!;
      for (const place of space.places) {
        if (place.name === target && place.use.copies === undefined) {
          return matchUse(place.use, spaceScale);
        }
      }
    } else if (rest.length === 2) {
      const [placeName, copyKey] = rest;
      for (const place of space.places) {
        if (
          place.name === placeName &&
          place.use.copies !== undefined &&
          place.use.copies.some((copy) => copy.key === copyKey)
        ) {
          return matchUse(place.use, spaceScale);
        }
      }
    }
    for (const opening of space.openings ?? []) {
      if (samePath(opening.path, rest)) {
        return matchUse(opening.use, spaceScale);
      }
    }
    const [head, ...tail] = rest;
    for (const child of space.children ?? []) {
      if (child.name !== head) continue;
      const nextScale: number = spaceScale * validPositive(child.scale);
      if ("repeat" in child && child.repeat !== undefined) {
        if (tail.length < 2) continue;
        const key = tail[0]!;
        const { keys, byKey } = child.repeat;
        // An override may remain declared after its literal member is removed.
        if ((members?.get(child.repeat)?.has(key) ?? keys?.includes(key)) === false) continue;
        const overrideSpace = byKey && Object.hasOwn(byKey, key) ? byKey[key]?.space : undefined;
        const found = walk(overrideSpace ?? child.space, tail.slice(1), nextScale, active, members);
        if (found !== null) return found;
      } else {
        const found = walk(child.space, tail, nextScale, active, members);
        if (found !== null) return found;
      }
    }
    return null;
  } finally {
    active.delete(space);
  }
}
