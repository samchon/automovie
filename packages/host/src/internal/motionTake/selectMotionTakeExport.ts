import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";

/**
 * Find the function of a loaded source module that builds the take: the export
 * a saved take names, otherwise the default export, otherwise the only function
 * the module exports.
 *
 * @param module The module's production-relative path, for the refusal.
 * @param saved The export name of the take being reopened.
 */
export function selectMotionTakeExport(
  namespace: Readonly<Record<string, unknown>>,
  module: string,
  saved?: string,
): {
  name: string;
  create: () =>
    | IAutoMovieHostMotionTakeSource
    | Promise<IAutoMovieHostMotionTakeSource>;
} {
  const functions: Map<string, unknown> = new Map(
    Object.entries(namespace).filter(
      ([, value]): boolean => typeof value === "function",
    ),
  );
  // Node gives a CommonJS module's whole `exports` as its default.
  const inner: unknown = (namespace.default as { default?: unknown } | undefined)
    ?.default;
  if (!functions.has("default") && typeof inner === "function")
    functions.set("default", inner);

  const name: string | undefined =
    saved ??
    (functions.has("default")
      ? "default"
      : functions.size === 1
        ? [...functions.keys()][0]
        : undefined);
  if (name === undefined)
    throw new Error(
      `Motion take source ${module} must default-export the function that builds its take`,
    );
  const create: unknown = functions.get(name);
  if (create === undefined)
    throw new Error(
      `Motion take source ${module} must export the function ${name} its saved take names`,
    );
  return {
    name,
    create: create as ReturnType<typeof selectMotionTakeExport>["create"],
  };
}
