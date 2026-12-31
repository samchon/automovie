import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { partSpaceRepeatCount } from "./partSpaceRepeatCount";

/**
 * Enumerate the surviving ordered member keys of a repeated child space (`IChildRepeat`),
 * enforcing F24 count validation (invalid authored count builds zero members and emits one
 * finding at `count`), accepting zero members cleanly, and computing exact real
 * `floor(span.length / span.spacing)` with an exact comparison at integer boundaries.
 */
export function expandPartSpaceRepeat(
  repeat: IAutoMovieCompilerQueryContext.IData<IAutoMoviePartSpace.IChildRepeat>,
  sourcePath: readonly (string | number)[],
  mode: "all" | "compact" = "all",
): {
  readonly keys: readonly string[];
  readonly generated?: { readonly count: number; readonly prefix: string };
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
} {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const prefix: string = repeat.keyPrefix ?? "";

  if (repeat.keys !== undefined) {
    const seen = new Set<string>();
    const keys: string[] = [];
    for (const [i, key] of repeat.keys.entries()) {
      if (!key || !key.trim()) {
        errors.push(
          familyFinding(
            "model.space",
            "range",
            [...sourcePath, "keys", i],
            key,
            "A repeated child key cannot be blank.",
            "Supply a non-empty literal key.",
          ),
        );
        continue;
      }
      if (seen.has(key)) {
        errors.push(
          familyFinding(
            "model.space",
            "duplicate",
            [...sourcePath, "keys", i],
            key,
            `Repeated child key "${key}" is taken.`,
            "Use distinct keys within one repeated child group.",
          ),
        );
        continue;
      }
      seen.add(key);
      keys.push(key);
    }
    return { keys, errors };
  }

  const count: number = partSpaceRepeatCount(repeat, sourcePath, errors);
  if (mode === "all") return { keys: enumerate(), errors };
  let keys: string[] | undefined;
  return {
    generated: { count, prefix },
    get keys(): readonly string[] {
      keys ??= enumerate();
      return keys;
    },
    errors,
  };

  function enumerate(): string[] {
    const result: string[] = [];
    for (let i: number = 0; i < count; ++i) result.push(`${prefix}${i}`);
    return result;
  }
}
