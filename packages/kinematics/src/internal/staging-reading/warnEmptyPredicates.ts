import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

/** Warn of a condition that joins none: `all` of none always holds, and `any` of none never does. */
export function warnEmptyPredicates(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  predicate: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
): void {
  if (predicate.type === "not")
    warnEmptyPredicates(report, [...segments, "of"], predicate.of);
  if (predicate.type !== "all" && predicate.type !== "any") return;
  predicate.of.forEach((part, index: number): void =>
    warnEmptyPredicates(report, [...segments, "of", index], part),
  );
  if (predicate.of.length > 0) return;
  AutoMovieGeometryRigReadingOperations.addFinding(report, {
    warning: true,
    kind: "missing",
    segments: [...segments, "of"],
    expected: "A condition at least",
    reason: predicate.type === "all"
      ? "All of no conditions hold, so this one always does."
      : "None of no conditions holds, so this one never does.",
    fix: "State a condition, or remove this one.",
  });
}
