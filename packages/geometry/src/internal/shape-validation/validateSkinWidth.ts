import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

/**
 * Require a positive whole number of influences for each vertex, 4 when absent.
 *
 * @returns The number, or `null` where it is refused.
 */
export function validateSkinWidth(
  influences: number | undefined,
  path: string,
  collector: IViolationAppendRangeSink,
): number | null {
  const width: number = influences ?? 4;
  if (Number.isInteger(width) && width > 0) return width;
  collector.push(
    "range",
    `${path}.influences`,
    `skin influences per vertex must be a positive integer, but was ${width}`,
    width,
  );
  return null;
}
