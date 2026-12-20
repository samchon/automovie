import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieExportOutcome } from "@automovie/interface";

/** Order addresses by their original components, never by an escaped path. */
export function compareExportOutcomes(
  left: IAutoMovieExportOutcome,
  right: IAutoMovieExportOutcome,
): number {
  const { compareCodeUnits } = AutoMovieGeometryText;
  const length: number = Math.min(left.source.length, right.source.length);
  for (let i: number = 0; i < length; ++i) {
    const order: number = compareCodeUnits(left.source[i]!, right.source[i]!);
    if (order !== 0) return order;
  }
  return left.source.length - right.source.length
    || compareCodeUnits(left.feature, right.feature)
    || compareCodeUnits(left.status, right.status)
    || compareCodeUnits(left.destination?.file ?? "", right.destination?.file ?? "")
    || compareCodeUnits(left.destination?.pointer ?? "", right.destination?.pointer ?? "");
}
