import type { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";

/**
 * Report each capture activity with its milliseconds since this call, both by
 * `now`, as one `capture timing` JSON line through `write`.
 *
 * @param write The diagnostic stream's writer.
 * @param now The clock, in milliseconds.
 * @returns The observer.
 */
export function createCaptureTimingObserver(
  write: (text: string) => void,
  now: () => number,
): AutoMovieHostCaptureSession.Observer {
  const started: number = now();
  return (activity: AutoMovieHostCaptureSession.Activity): void => {
    const event: AutoMovieHostCaptureSession.Activity & {
      sinceStartMilliseconds: number;
    } = {
      ...activity,
      sinceStartMilliseconds: now() - started,
    };
    write(`capture timing ${JSON.stringify(event)}\n`);
  };
}
