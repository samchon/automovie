import { AutoMovieCompiler } from "@automovie/compiler";
import { types } from "node:util";

/**
 * Open a session that counts the operations it executes. An answer from a kept result
 * executes nothing.
 */
export function createWorkCounter(): {
  readonly compiler: AutoMovieCompiler;

  /** Executions since the last call whose names begin so, by name. */
  readonly take: (prefix: string) => Readonly<Record<string, number>>;
} {
  const runs: Map<string, number> = new Map();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    capacity: 64 * 1024 * 1024,
    brands: types,
    observe: ({ type, name }) => {
      if (type === "execute") runs.set(name, (runs.get(name) ?? 0) + 1);
    },
  });
  return {
    compiler,
    take: (prefix) => {
      const taken: Record<string, number> = Object.fromEntries(
        [...runs].filter(([name]) => name.startsWith(prefix)).sort(),
      );
      runs.clear();
      return taken;
    },
  };
}
