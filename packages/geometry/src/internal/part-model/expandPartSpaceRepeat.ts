import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";

/**
 * Enumerate the surviving ordered member keys of a repeated child space (`IChildRepeat`),
 * enforcing F24 count validation (invalid authored count builds zero members and emits one
 * finding at `count`), accepting zero members cleanly, and flooring `span.length / span.spacing`.
 */
export function expandPartSpaceRepeat(
  repeat: IAutoMoviePartSpace.IChildRepeat,
  sourcePath: readonly (string | number)[],
): {
  readonly keys: readonly string[];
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

  if (repeat.count !== undefined) {
    const rawCount: unknown = repeat.count;
    if (
      typeof rawCount !== "number" ||
      !(Math.abs(rawCount) < Infinity) ||
      !Number.isSafeInteger(rawCount) ||
      rawCount < 0 ||
      rawCount > 0xffffffff
    ) {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          [...sourcePath, "count"],
          typeof rawCount === "number" && Math.abs(rawCount) < Infinity ? rawCount : null,
          "A repeated child count must be a non-negative whole number.",
          "State a whole count of 0 or greater.",
        ),
      );
      return { keys: [], errors };
    }
    const keys: string[] = [];
    for (let i: number = 0; i < rawCount; ++i) keys.push(`${prefix}${i}`);
    return { keys, errors };
  }

  if (repeat.span !== undefined) {
    const rawSpan = repeat.span as { readonly length?: unknown; readonly spacing?: unknown };
    const len: unknown = rawSpan.length;
    const spacing: unknown = rawSpan.spacing;
    if (typeof len !== "number" || !(len >= 0 && len < Infinity)) {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          [...sourcePath, "span", "length"],
          typeof len === "number" && Math.abs(len) < Infinity ? len : null,
          "A repeated child span length must be finite and non-negative.",
          "State a span length of 0 m or greater.",
        ),
      );
    }
    if (typeof spacing !== "number" || !(spacing > 0 && spacing < Infinity)) {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          [...sourcePath, "span", "spacing"],
          typeof spacing === "number" && Math.abs(spacing) < Infinity ? spacing : null,
          "A repeated child spacing must be finite and positive.",
          "State a spacing strictly greater than 0 m.",
        ),
      );
    }
    if (errors.length > 0) return { keys: [], errors };
    const count: number = Math.floor((len as number) / (spacing as number));
    if (!Number.isSafeInteger(count) || count > 0xffffffff) {
      errors.push(
        familyFinding(
          "model.space",
          "range",
          [...sourcePath, "span"],
          null,
          "Derived repeated child count is not representable.",
          "Increase spacing or reduce span length.",
        ),
      );
      return { keys: [], errors };
    }
    const keys: string[] = [];
    for (let i: number = 0; i < count; ++i) keys.push(`${prefix}${i}`);
    return { keys, errors };
  }

  errors.push(
    familyFinding(
      "model.space",
      "missing",
      [...sourcePath, "count"],
      null,
      "A repeated child must state keys, count, or span.",
      "Supply keys, a whole count, or a span length and spacing.",
    ),
  );
  return { keys: [], errors };
}
