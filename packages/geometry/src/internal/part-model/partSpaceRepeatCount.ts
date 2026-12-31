import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { familyFinding } from "../family/familyFinding";

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/** Count generated members without allocating their keys. Literal keys have their own admission. */
export function partSpaceRepeatCount(
  repeat: IAutoMovieCompilerQueryContext.IData<Pick<IAutoMoviePartSpace.IChildRepeat, "count" | "span">>,
  sourcePath: readonly (string | number)[] = [],
  errors?: Finding[],
): number {
  if (repeat.count !== undefined) {
    const count: unknown = repeat.count;
    if (typeof count === "number" && Number.isSafeInteger(count) && count >= 0 && count <= 0xffffffff)
      return count;
    errors?.push(familyFinding(
      "model.space",
      "range",
      [...sourcePath, "count"],
      typeof count === "number" && Math.abs(count) < Infinity ? count : null,
      "A repeated child count must be a non-negative whole number.",
      "State a whole count of 0 or greater.",
    ));
    return 0;
  }
  if (repeat.span === undefined) {
    errors?.push(familyFinding(
      "model.space",
      "missing",
      [...sourcePath, "count"],
      null,
      "A repeated child must state keys, count, or span.",
      "Supply keys, a whole count, or a span length and spacing.",
    ));
    return 0;
  }
  const { length, spacing } = repeat.span as { readonly length?: unknown; readonly spacing?: unknown };
  // The quotient must address a finite key array.
  const validLength = typeof length === "number" && length >= 0 && length < Infinity;
  const validSpacing = typeof spacing === "number" && spacing > 0 && spacing < Infinity;
  if (!validLength)
    errors?.push(familyFinding(
      "model.space",
      "range",
      [...sourcePath, "span", "length"],
      typeof length === "number" && Math.abs(length) < Infinity ? length : null,
      "A repeated child span length must be finite and non-negative.",
      "State a span length of 0 m or greater.",
    ));
  if (!validSpacing)
    errors?.push(familyFinding(
      "model.space",
      "range",
      [...sourcePath, "span", "spacing"],
      typeof spacing === "number" && Math.abs(spacing) < Infinity ? spacing : null,
      "A repeated child spacing must be finite and positive.",
      "State a spacing above 0 m.",
    ));
  if (!validLength || !validSpacing) return 0;

  // Consecutive integers through the first inadmissible count are exact.
  // A rounded quotient can cross a floor boundary only by landing on it.
  const ratio: number = length / spacing;
  if (ratio <= 0x100000000) {
    if (ratio === 0 || !Number.isInteger(ratio)) return Math.floor(ratio);
    const [span, step] = finiteBinary64Grid([length, spacing]);
    if (BigInt(ratio) * step! > span!) return ratio - 1;
    if (ratio <= 0xffffffff) return ratio;
  }
  errors?.push(familyFinding(
    "model.space",
    "range",
    [...sourcePath, "span"],
    null,
    "Derived repeated child count is not representable.",
    "Increase spacing or reduce span length.",
  ));
  return 0;
}
