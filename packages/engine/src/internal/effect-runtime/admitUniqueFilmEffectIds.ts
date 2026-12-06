import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";

export function admitUniqueFilmEffectIds<T>(
  values: readonly T[],
  kind: string,
  key: (value: T) => string,
): void {
  const ids: Set<string> = new Set();
  for (const [, value] of values.entries()) {
    const id: string = key(value);
    if (ids.has(id))
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Film effect world ${kind} id "${id}" must be unique.`,
      );
    ids.add(id);
  }
}
