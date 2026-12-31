import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

/**
 * Install an optional part operation on its first demand in this session.
 * Keep only the tracked call. Every use supplies its own context and key.
 */
export function openPartQuery<Key, Value, Kind extends string, Fallback = null>(
  registry: IAutoMovieCompilerRegistry,
  define: () => IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
): ReturnType<typeof registry.register<Key, Value, Kind, Fallback>> {
  let query: ReturnType<typeof registry.register<Key, Value, Kind, Fallback>> | undefined;
  return (context, key) => {
    query ??= registry.register(define());
    return query(context, key);
  };
}
