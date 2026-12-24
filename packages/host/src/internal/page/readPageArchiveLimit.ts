import { readProductionSettings } from "../production/readProductionSettings";
import type { IPageArchiveLimit } from "./IPageArchiveLimit";
import { PAGE_ARCHIVE_LIMIT } from "./PAGE_ARCHIVE_LIMIT";

/**
 * Read the limit of the stored archives from `automovie.archives` in a
 * production's `package.json`: `maximumBytes` for all of them together and
 * `maximumDays` since the last use. Each is a number above zero, or null for
 * no limit. One that is left out keeps its default.
 *
 * @throws When the field or one of its values has another form.
 */
export function readPageArchiveLimit(root: string): IPageArchiveLimit {
  const { archives } = readProductionSettings(root);
  if (archives === undefined) return PAGE_ARCHIVE_LIMIT;
  if (typeof archives !== "object" || archives === null || Array.isArray(archives))
    throw new Error("automovie.archives must be an object.");
  const limit: Record<keyof IPageArchiveLimit, number | null> = {
    ...PAGE_ARCHIVE_LIMIT,
  };
  for (const [field, value] of Object.entries(archives)) {
    if (field !== "maximumBytes" && field !== "maximumDays")
      throw new Error(
        `automovie.archives.${field} is unknown; use maximumBytes, maximumDays.`,
      );
    if (
      value !== null &&
      (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
    )
      throw new Error(
        `automovie.archives.${field} must be a number above 0, or null for no limit.`,
      );
    limit[field] = value;
  }
  return limit;
}
