import type { IAutoMovieCompilerJobRequest } from "../../../session";
import type { IForest } from "./IForest";

const sizes = new WeakMap<object, number>();

/** Count the immutable diagnostic payload retained beside a declaration, including refused edits. */
export function admissionBytes(
  items: ReturnType<IForest["admissions"]["get"]>,
  meter?: Pick<IAutoMovieCompilerJobRequest.ITrial, "debit" | "checkpoint">,
): number {
  if (!items) return 0;
  const known = sizes.get(items);
  if (known !== undefined) return known;
  const seen = new Set<object>();
  function measure(value: unknown): number {
    if (meter && !meter.debit("operations")) meter.checkpoint?.("measuring admissions");
    if (typeof value === "string") return 8 + 2 * value.length;
    if (!value || typeof value !== "object" || seen.has(value)) return 8;
    seen.add(value);
    let bytes = 8;
    for (const key of Object.keys(value)) bytes += measure(Reflect.get(value, key));
    return bytes;
  }
  const bytes = measure(items);
  sizes.set(items, bytes);
  return bytes;
}
