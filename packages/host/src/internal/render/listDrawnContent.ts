import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

/**
 * Warn of each black, still or silent interval that the drawn film itself has
 * and no allowance declares. It may be a cut to black, a held portrait or a
 * pause, so it does not block the delivery.
 *
 * @param checks The detectors the delivery is checked by.
 */
export function listDrawnContent(
  findings: readonly IAutoMovieDeliveryContentAudit.IFinding[],
  checks: readonly string[],
): IAutoMovieVideoEncodingError[] {
  return findings.flatMap(
    (
      finding: IAutoMovieDeliveryContentAudit.IFinding,
    ): IAutoMovieVideoEncodingError[] => {
      if (
        finding.kind !== "content" ||
        finding.outcome !== "drawn" ||
        !checks.includes(finding.detector)
      )
        return [];
      const start: number = toSeconds(finding.start);
      return [
        {
          domain: "video-encoding",
          kind: "delivery",
          severity: "warning",
          path: "delivery.allowances",
          value: finding.detector,
          expected: "An allowance for each interval the film means to have.",
          reason: `The film itself is ${finding.detector} from ${start} s to ${toSeconds(finding.end)} s.`,
          fix: "Declare the interval in delivery.allowances when it is meant, or change the scene.",
          location: { filmTime: start },
        },
      ];
    },
  );
}

function toSeconds({
  ticks,
  timeBase,
}: IAutoMovieDeliveryContentAudit.ITimestamp): number {
  return (ticks * timeBase[0]) / timeBase[1];
}
