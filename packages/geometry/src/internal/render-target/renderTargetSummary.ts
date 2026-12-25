import type {
  IAutoMovieCompareRenderTarget,
  IAutoMovieRenderTargetDrift,
} from "@automovie/interface";

import { compareRenderTarget } from "./compareRenderTarget";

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
