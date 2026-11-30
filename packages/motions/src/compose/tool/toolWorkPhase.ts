/* Keep the tool at its entry phase outside the working window. */
export function toolWorkPhase(
  ready: number,
  recover: number,
  period: number,
  entry: number,
): (seconds: number) => number {
  return (seconds: number): number =>
    seconds <= ready || seconds >= recover
      ? entry
      : ((seconds - ready) / period + entry) % 1;
}
