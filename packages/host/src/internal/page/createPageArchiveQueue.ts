/**
 * Serialize cold preparations to bound peak memory. Requests for the same
 * file share progress and completion. A recovery needs a fresh preparation
 * even if the earlier request finds a file by the time it runs.
 */
export function createPageArchiveQueue<Progress, Outcome>(): (
  file: string,
  replace: boolean,
  begin: () => Progress,
  run: (progress: Progress) => Promise<Outcome>,
) => IPreparation<Progress, Outcome> {
  const preparing: Map<string, IPreparation<Progress, Outcome>> = new Map();
  let tail: Promise<void> = Promise.resolve();
  return (file, replace, begin, run) => {
    const active = preparing.get(file);
    if (active && (!replace || active.replace)) return active;
    const progress: Progress = begin();
    const next: IPreparation<Progress, Outcome> = {
      replace,
      progress,
      promise: tail.then(() => run(progress)).finally((): void => {
        if (preparing.get(file) === next) preparing.delete(file);
      }),
    };
    preparing.set(file, next);
    tail =
      next.promise.then((): void => undefined).catch((): void => undefined);
    return next;
  };
}

interface IPreparation<Progress, Outcome> {
  readonly replace: boolean;
  readonly progress: Progress;
  readonly promise: Promise<Outcome>;
}
