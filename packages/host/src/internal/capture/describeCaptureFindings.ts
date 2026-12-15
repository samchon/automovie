import type { ICaptureFindingSummary } from "./ICaptureFindingSummary";

/**
 * The finding outcome, then each fixed, new, worse or unmatched finding, one
 * per line. A carried finding that did not get worse prints nothing.
 */
export function describeCaptureFindings(
  diff: ICaptureFindingSummary,
): string[] {
  if (!diff.success)
    return [
      `findings not compared: no diagnostics in ${diff.lacking
        .map((side: "earlier" | "current"): string =>
          side === "earlier" ? "the earlier round" : "this capture",
        )
        .join(" or ")}`,
    ];
  return [
    `findings ${diff.outcome}`,
    ...diff.entries.flatMap((entry): string[] => {
      const name: string = `${entry.category} ${entry.check} ${entry.code} ${entry.key} in ${entry.scope}`;
      return entry.state === "unmatched"
        ? [`unmatched ${name}: ${entry.cause}`]
        : entry.state === "carried"
          ? entry.change === "worse"
            ? [`worse ${name}`]
            : []
          : [`${entry.state} ${name}`];
    }),
  ];
}
