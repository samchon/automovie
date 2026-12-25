import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { READ_FIELDS } from "./READ_FIELDS";

/** Members that name a statement or a variant and ask nothing. */
const NAMES: ReadonlySet<string> = new Set(["type", "id", "location"]);

/**
 * List the fields of a declared statement that no part of the engine reads.
 *
 * Members of a list are one field, so a field is told once however often it was written. What
 * holds other statements has no entry of its own in a report, and nothing is told of it.
 */
export function reportUnread(
  declared: IAutoMovieStagingStatement,
): readonly string[] {
  if (
    declared.type === "group" ||
    declared.type === "cycle" ||
    declared.type === "choice"
  )
    return [];
  const read: readonly string[] = READ_FIELDS[declared.type];
  const unread: Set<string> = new Set();
  const walk = (value: unknown, path: string): void => {
    if (value === undefined || read.includes(path)) return;
    if (Array.isArray(value)) for (const one of value) walk(one, path);
    else if (
      typeof value === "object" &&
      value !== null &&
      (path === "" ||
      read.some((
      one,
    ) => one.startsWith(`${path}.`)))
    ) {
      for (const [name, member] of Object.entries(value))
        if (!NAMES.has(name))
          walk(member, path === "" ? name : `${path}.${name}`);
    } else unread.add(path);
  };
  walk(declared, "");
  return [...unread];
}
