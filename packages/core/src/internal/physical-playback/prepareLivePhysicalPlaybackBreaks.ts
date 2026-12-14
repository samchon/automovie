import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalImpulseEvent,
} from "@automovie/interface";

/**
 * Whether a segment reads the cached interval `[step, step + 1] / rate` as a
 * chord: it touches a contact episode there, or an impulse strikes its body
 * at the interval's start. A receipt stamps the cached frame closing each
 * interval its contact touched, so it includes the interval whose end lies
 * within its episode. The lists are read at the interval, so a run may still
 * be writing them.
 */
export function prepareLivePhysicalPlaybackBreaks(
  contacts: readonly IAutoMovieContactReceipt[],
  impulses: readonly IAutoMoviePhysicalImpulseEvent[],
  rate: number,
): (step: number) => (body: string, bone: string) => boolean {
  return (step) => {
    const end: number = step + 1;
    const touching: readonly IAutoMovieContactReceipt[] = contacts.filter(
      (receipt): boolean =>
        Math.round(receipt.start * rate) <= end &&
        Math.round(receipt.end * rate) >= end,
    );
    const striking: readonly IAutoMoviePhysicalImpulseEvent[] =
      impulses.filter(
        (impulse): boolean => Math.round(impulse.time * rate) === step,
      );
    return (body, bone) =>
      striking.some((impulse): boolean => impulse.body === body) ||
      touching.some(
        (receipt): boolean =>
          (receipt.a.body === body && receipt.a.bone === bone) ||
          (receipt.b.body === body && receipt.b.bone === bone),
      );
  };
}
