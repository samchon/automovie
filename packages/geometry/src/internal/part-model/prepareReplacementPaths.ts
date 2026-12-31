import type {
  IAutoMovieCompilerQueryContext,
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { resolveOccurrencePathForReplacement } from "./resolveOccurrencePathForReplacement";

type Placement = IAutoMovieStagingBody.IPlacement;
type Repeat = IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace.IChildRepeat>;
interface IExpansion {
  readonly keys: readonly string[];
  readonly generated?: { readonly count: number; readonly prefix: string };
}

type Entries = readonly { readonly name: string }[];
interface IScannedNames {
  next: number;
  readonly first: Map<string, number>;
}

/** Share resolved paths and surviving repeat keys within one space revision. */
export function prepareReplacementPaths(
  space: IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace> | undefined,
  expand: (repeat: Repeat, sourcePath?: readonly (string | number)[], mode?: "compact") => IExpansion,
): (placement: Placement) => readonly string[] {
  if (!space) return (placement) => placement.path;
  let paths: Map<Placement, readonly string[]> | undefined;
  let expansions: Map<Repeat, IExpansion> | undefined;
  let names: Map<Entries, IScannedNames> | undefined;
  const selection = { member, indexOf };

  function member(repeat: Repeat, ordinal: number): string | undefined {
    let result: IExpansion | undefined = expansions?.get(repeat);
    if (!result) {
      result = expand(repeat, [], "compact");
      expansions ??= new Map();
      expansions.set(repeat, result);
    }
    const generated = result.generated;
    if (!generated) return result.keys[ordinal];
    return Number.isSafeInteger(ordinal) && ordinal >= 0 && ordinal < generated.count
      ? `${generated.prefix}${ordinal}`
      : undefined;
  }

  // Preserve findIndex order without visiting later siblings until asked.
  function indexOf(entries: Entries, name: string): number {
    if (entries.length <= 1) return entries[0]?.name === name ? 0 : -1;
    names ??= new Map();
    let scanned: IScannedNames | undefined = names.get(entries);
    if (!scanned) {
      scanned = { first: new Map(), next: 0 };
      names.set(entries, scanned);
    }
    const known: number | undefined = scanned.first.get(name);
    if (known !== undefined) return known;
    while (scanned.next < entries.length) {
      const index: number = scanned.next++;
      const key: string = entries[index]!.name;
      if (!scanned.first.has(key)) scanned.first.set(key, index);
      if (key === name) return index;
    }
    return -1;
  }

  return (placement) => {
    if (!placement.iterations.length) return placement.path;
    const known: readonly string[] | undefined = paths?.get(placement);
    if (known) return known;
    const path: readonly string[] = resolveOccurrencePathForReplacement(
      placement,
      expand,
      space,
      selection,
    );
    paths ??= new Map();
    paths.set(placement, path);
    return path;
  };
}
