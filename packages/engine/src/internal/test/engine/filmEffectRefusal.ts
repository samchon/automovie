import { AutoMovieEngineFilmEffectRuntimeError } from "../../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";

/**
 * Run the supplied task and report accepted or the actual film-effect error
 * code, preserving unexpected thrown values in the original unexpected-text
 * branch. The canonical error class is shared with the product throwers; no
 * foreign method or global is replaced.
 */
export function filmEffectRefusal(task: () => unknown): string {
  try {
    task();
    return "accepted";
  } catch (error: unknown) {
    return error instanceof AutoMovieEngineFilmEffectRuntimeError
      ? error.code
      : `unexpected: ${String(error)}`;
  }
}
