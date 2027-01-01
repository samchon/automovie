import type { IAutoMovieCompilerJobRequest } from "../../session";

/**
 * Observe engine work, and stop a bounded experiment before the work it cannot pay for.
 *
 * Every engine charge precedes its work, so each one is a safe boundary. The calculation
 * throws there and leaves no answer. An observing trial keeps its method receivers.
 *
 * @param stage What stays unresolved when the caller names nothing nearer.
 */
export function boundTrial(
  trial: IAutoMovieCompilerJobRequest.ITrial | undefined,
  stage: string,
): IBoundTrial | undefined {
  const checkpoint = trial?.checkpoint?.bind(trial);
  if (!trial) return undefined;
  if (!checkpoint) return { debit: trial.debit.bind(trial), reserve: trial.reserve.bind(trial) };
  return {
    debit(resource, count, unresolved) {
      if (!trial.debit(resource, count)) checkpoint(unresolved?.() ?? stage);
    },
    reserve(bytes) {
      checkpoint(stage, bytes);
      return trial.reserve(bytes);
    },
  };
}

/** What an engine calculation charges and reserves. */
interface IBoundTrial {
  readonly debit: (
    resource: IAutoMovieCompilerJobRequest.Resource,
    count?: number,
    unresolved?: () => string,
  ) => void;
  readonly reserve: (bytes: number) => () => void;
}
