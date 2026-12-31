import type { IAutoMovieVideoEncodingError } from "@automovie/interface";

/** Keep the phase that failed and its original host failure. */
export function renderDeliveryFailure(
  phase: string,
  cause: unknown,
): IAutoMovieVideoEncodingError {
  return {
    domain: "video-encoding",
    kind: "delivery",
    severity: "error",
    path: `delivery.${phase}`,
    value: cause,
    expected: "A completed render and a releasable delivery.",
    reason: cause instanceof Error ? cause.message : String(cause),
    fix: "Address the reported render or delivery failure before retrying.",
  };
}
