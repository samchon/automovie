import type {
  IAutoMovieCompareRenderTarget,
  IAutoMovieRenderTargetDrift,
} from "@automovie/interface";

import { compareRenderTarget } from "./compareRenderTarget";

/**
 * One-line summary of render target freshness or drift from
 * {@link compareRenderTarget}.
 *
 * @reference RFC 8785 (JSON Canonicalization Scheme, JCS).
 */
export function renderTargetSummary(
  props: IAutoMovieCompareRenderTarget.IProps,
): string {
  const {
    fresh,
    drift,
  }: { fresh: boolean; drift: IAutoMovieRenderTargetDrift[] } =
    compareRenderTarget(props);
  return fresh
    ? `fresh: ${props.reported.digest}`
    : `stale: report ${props.reported.digest} against current ${props.current.digest}; ${drift
        .map(
          (entry: IAutoMovieRenderTargetDrift): string =>
            `${entry.field} ${entry.reported} -> ${entry.current}`,
        )
        .join(", ")}`;
}
