import type {
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicsCache,
} from "@automovie/interface";

import { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";

/*
 * Restore the complete solver and causal prefix selected by sampled-input
 * equivalence.
 *
 * The caller selects an equivalent completed cached interval and supplies empty
 * destination collections. Frames and completed receipts remain borrowed;
 * snapshot bytes, controller state and diagnostics are copied. A copy failure
 * leaves a partial destination that the failed run must discard, but builds no
 * world. A successful return hands the caller its world.
 */
export function restorePhysicalSimulationCheckpoint(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  previous: IAutoMoviePhysicalSimulation | undefined,
  cache: IAutoMoviePhysicsCache,
  start: number,
  diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
): AutoMovieEngineXpbdWorld {
  if (start > 0 && previous) {
    for (let index: number = 0; index <= start; index++)
      cache.frames.push(previous.cache.frames[index]!);
    for (let step: number = 0; step <= start; step++) {
      const bytes: Uint8Array | undefined = previous.cache.checkpoints[step];
      const state: IAutoMoviePhysicalControllerCheckpoint | undefined =
        previous.cache.controllerCheckpoints[step];
      const recovery:
        | Record<string, IAutoMoviePhysicalRecoveryState>
        | undefined = previous.cache.balanceCheckpoints[step];
      if (bytes) cache.checkpoints[step] = bytes.slice();
      if (state) cache.controllerCheckpoints[step] = structuredClone(state);
      if (recovery) cache.balanceCheckpoints[step] = structuredClone(recovery);
    }
    Object.assign(
      cache.recovery,
      structuredClone(previous.cache.balanceCheckpoints[start] ?? {}),
    );
    for (const state of Object.values(cache.recovery))
      state.offsets = { ...state.offsets };
    const control: IAutoMoviePhysicalControllerCheckpoint =
      previous.cache.controllerCheckpoints[start]!;
    for (let index: number = 0; index < (control.ownershipCount ?? 0); index++)
      cache.ownership.push(previous.cache.ownership[index]!);
    for (const entry of previous.cache.supportWrenches)
      if (entry.seconds <= start / input.rate)
        cache.supportWrenches.push(entry);

    for (const receipt of previous.cache.contacts.slice(
      0,
      control.contactCount,
    )) {
      const episode: (typeof control.episodes)[number] | undefined =
        control.episodes
          .filter((open): boolean => open.receipt.id === receipt.id)
          .at(-1);
      cache.contacts.push(
        episode
          ? {
              ...structuredClone(episode.receipt),
              samples: receipt.samples!.slice(0, episode.sampleCount),
            }
          : receipt,
      );
    }
    for (const entry of previous.tracking)
      if (entry.seconds <= start / input.rate)
        diagnostics.push(structuredClone(entry));

    // Finish every fallible prefix copy before building the world.
    // The caller receives sole disposal ownership immediately on return.
    return AutoMovieEngineXpbdWorld.restoreSnapshot(
      previous.cache.checkpoints[start]!,
    );
  }
  return new AutoMovieEngineXpbdWorld(input.gravity);
}
