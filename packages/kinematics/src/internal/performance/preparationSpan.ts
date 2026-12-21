import type { IAutoMoviePreparationHost as Host } from "@automovie/interface";

/** Close the host span even if the measured operation refuses or throws. */
export function preparationSpan<T>(phase: Host.Phase, id: string, operation: () => T): T {
  const close = (globalThis as Host).__automovieMotionPhase?.(phase, id, phase);
  try {
    return operation();
  } finally {
    close?.();
  }
}
