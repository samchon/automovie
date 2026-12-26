import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";

/**
 * Name the failed regions of one coverage report on a single line.
 *
 * A capture record keeps only an error's message, so the message carries the
 * areas, or the reason why none were measured, that the report attached as the
 * cause would otherwise lose. The regions keep the report's order.
 */
export function describeHumanGarmentCoverage(
  { regions, findings = [] }: IAutoMovieGarmentStretchFit.IReport,
): string {
  if (!regions.length && !findings.length) return "no required region";
  return [...findings, ...regions.filter(({ success }) => !success).map(
    ({ name, required, uncovered, unresolved, reason, bare }) => `${name}: ${
      reason ?? `${uncovered.toPrecision(6)} uncovered and ${unresolved.toPrecision(6)} unresolved of ${
        required.toPrecision(6)} m^2${bare ? `, the largest ${describeBare(bare)}` : ""}`}`,
  )].join("; ");
}

function describeBare({ at: { x, y, z }, gap }: IAutoMovieGarmentStretchFit.IBare): string {
  return `at (${[x, y, z].map((value) => value.toFixed(3)).join(", ")}) with ${
    gap === null ? "no cloth over it" : `cloth at ${(1000 * gap).toFixed(2)} mm`}`;
}
