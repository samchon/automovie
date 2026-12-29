import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { shewchukTwoProduct } from "../binary64/shewchuk/shewchukTwoProduct";
import { familyFinding } from "../family/familyFinding";

/**
 * Enumerate the surviving ordered member keys of a repeated child space (`IChildRepeat`),
 * enforcing F24 count validation (invalid authored count builds zero members and emits one
 * finding at `count`), accepting zero members cleanly, and computing exact real
 * `floor(span.length / span.spacing)` via two-product residual certification.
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
    const count: number = exactFloorQuotient(len as number, spacing as number);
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

/**
 * Exact real `floor(len / spacing)` on binary64 values via exact power-of-two rescaling
 * and Shewchuk two-product residual checks (zero blanket epsilon).
 */
function exactFloorQuotient(len: number, spacing: number): number {
  if (len === 0) return 0;
  let q: number = Math.floor(len / spacing);
  if (!Number.isSafeInteger(q) || q < 0 || q > 0xffffffff) return q;

  const maxMag: number = Math.max(len, spacing);
  const exp: number = Math.max(-900, Math.min(900, Math.floor(Math.log2(maxMag))));
  const scale: number = exp === 0 ? 1 : powBinary64(2, -exp);
  const sLen: number = len * scale;
  const sSpacing: number = spacing * scale;
  if (!(sSpacing > 0 && sLen < Infinity && sSpacing < Infinity)) return q;

  const prod = new Float64Array(2);
  while (q > 0) {
    shewchukTwoProduct(q, sSpacing, prod);
    const lo: number = prod[0]!;
    const hi: number = prod[1]!;
    if (hi > sLen || (hi === sLen && lo > 0)) {
      --q;
    } else {
      break;
    }
  }
  while (q < 0xffffffff) {
    const next: number = q + 1;
    shewchukTwoProduct(next, sSpacing, prod);
    const lo: number = prod[0]!;
    const hi: number = prod[1]!;
    if (hi < sLen || (hi === sLen && lo <= 0)) {
      q = next;
    } else {
      break;
    }
  }
  return q;
}
