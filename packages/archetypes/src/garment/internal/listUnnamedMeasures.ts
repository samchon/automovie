import type {
  IAutoMovieArchetypeError,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Make each number of the measures no number in turn, and list every one whose
 * refusal does not name that field or names an internal figure instead.
 */
export function listUnnamedMeasures<Params>(
  params: Params,
  draft: (
    changed: Params,
  ) => IAutoMovieResult<unknown, IAutoMovieArchetypeError, null>,
): string[] {
  return numbers(params, "").flatMap(({ path, value }): string[] => {
    const cut = draft(value as Params);
    if (cut.success) return [`${path}: accepted`];
    const names: string[] = cut.errors.map((error) =>
      "axis" in error ? error.axis : error.path,
    );
    return names.includes(path) &&
      !names.some((name) => name.startsWith("figures"))
      ? []
      : [`${path}: ${names.join(", ")}`];
  });
}

/** Every number under `node`, with a copy of `node` where it alone is `NaN`. */
function numbers(
  node: unknown,
  path: string,
): { path: string; value: unknown }[] {
  if (typeof node === "number") return [{ path, value: Number.NaN }];
  if (typeof node !== "object" || node === null) return [];
  return Object.entries(node).flatMap(([key, child]) =>
    numbers(
      child,
      Array.isArray(node)
        ? `${path}[${key}]`
        : path === ""
          ? key
          : `${path}.${key}`,
    ).map((one) => ({
      path: one.path,
      value: Array.isArray(node)
        ? node.map((each, i) => (i === Number(key) ? one.value : each))
        : { ...node, [key]: one.value },
    })),
  );
}
