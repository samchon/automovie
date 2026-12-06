import type { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";

/** Report times relative to the capture invocation on the CLI diagnostic stream. */
export function createCaptureTimingObserver(): AutoMovieCliCaptureHost.Observer {
  const started: number = performance.now();
  return (activity: AutoMovieCliCaptureHost.Activity): void => {
    const event = {
      ...activity,
      sinceStartMilliseconds: performance.now() - started,
    };
    process.stderr.write(`capture timing ${JSON.stringify(event)}\n`);
  };
}
