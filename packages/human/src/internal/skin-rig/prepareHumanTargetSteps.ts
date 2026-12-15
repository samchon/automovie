import type { IHumanTargetSteps } from "./IHumanTargetSteps";

/**
 * Run the binding prefix immediately. Subsequent yields separate complete
 * shape keys, so dispatch timing affects neither arithmetic nor key order.
 * Only time spent inside the generator belongs to the target stage.
 */
export function prepareHumanTargetSteps<T>(
  build: (elapsed: () => number) => Generator<undefined, T>,
  track: boolean,
): IHumanTargetSteps<T> {
  let active: number = 0;
  let resumeAt: number = track ? performance.now() : 0;
  function elapsed(): number {
    return active + (performance.now() - resumeAt);
  }
  const steps: Generator<undefined, T> = build(elapsed);
  let step: IteratorResult<undefined, T> = steps.next();
  if (track) active = elapsed();
  function advance(pending?: () => boolean): void {
    if (step.done) return;
    if (track) resumeAt = performance.now();
    while (!step.done && (pending === undefined || pending())) step = steps.next();
    if (track) active = elapsed();
  }
  function finish(): T {
    advance();
    return step.value!;
  }
  return { advance, finish };
}
