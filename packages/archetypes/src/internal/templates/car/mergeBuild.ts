import type { DeepPartial } from "./DeepPartial";

/** Recursively merge plain object records while keeping arrays and primitives as leaves. */
export function mergeBuild<T extends object>(base: T, patch: DeepPartial<T> | undefined): T {
  if (patch === undefined) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const prev = out[key];
    if (
      typeof prev === "object" &&
      prev !== null &&
      !Array.isArray(prev) &&
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
    ) {
      out[key] = mergeBuild(prev, value as DeepPartial<typeof prev>);
    } else {
      out[key] = value;
    }
  }
  return out as T;
}
