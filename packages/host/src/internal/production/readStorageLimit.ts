import type { IStorageLimit } from "./IStorageLimit";
import { readProductionSettings } from "./readProductionSettings";

/**
 * Read a limit of stored data from one field of `automovie` in a production's
 * `package.json`: `maximumBytes` for everything together and `maximumDays`
 * since the last use. Each is a number above zero, or null for no limit.
 *
 * @param base The limit of a production that states none. A value that is left
 *   out keeps the one of this limit.
 * @throws When the field or one of its values has another form.
 */
export function readStorageLimit(
  root: string,
  field: "archives" | "checkpoints",
  base: IStorageLimit,
): IStorageLimit {
  const given: unknown = readProductionSettings(root)[field];
  if (given === undefined) return base;
  if (typeof given !== "object" || given === null || Array.isArray(given))
    throw new Error(`automovie.${field} must be an object.`);
  const limit: Record<keyof IStorageLimit, number | null> = { ...base };
  for (const [name, value] of Object.entries(given)) {
    if (name !== "maximumBytes" && name !== "maximumDays")
      throw new Error(
        `automovie.${field}.${name} is unknown; use maximumBytes, maximumDays.`,
      );
    // A number that JSON cannot hold, such as 1e999, is read as infinite.
    if (
      value !== null &&
      (typeof value !== "number" || value <= 0 || value === Infinity)
    )
      throw new Error(
        `automovie.${field}.${name} must be a number above 0, or null for no limit.`,
      );
    limit[name] = value;
  }
  return limit;
}
