import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";

/** Time a requested capture stage only when an observer is present. */
export function beginCaptureStage(
  observe: AutoMovieCliCaptureHost.Observer | undefined,
  stage: AutoMovieCliCaptureHost.Stage,
): (() => void) | undefined {
  if (observe === undefined) return undefined;
  const started: number = performance.now();
  observe({ type: "requested", stage });
  return (): void =>
    observe({
      type: "acknowledged",
      stage,
      elapsedMilliseconds: performance.now() - started,
    });
}
