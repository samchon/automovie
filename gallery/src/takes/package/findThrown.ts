import type { IAutoMovieError } from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import { describeThrown } from "./describeThrown";

/**
 * Turn a reader's thrown failure into a finding, so that a take keeps what was
 * read before it.
 *
 * @param error The thrown value.
 * @param subject The subject that was read.
 * @param path What was read of it.
 * @returns The finding, whose value is the stack of a thrown `Error`.
 */
export function findThrown(error: unknown, subject: string, path: string): IAutoMovieError {
  if (ArchetypeRegistry.isArchetypeError(error)) return PlaygroundConstraintRefusal.placed(error, subject);
  return PlaygroundConstraintRefusal.finding(
    subject, path, error instanceof Error ? error.stack ?? null : null,
    describeThrown(error, `reading ${path} of ${subject}`),
    "Repair the reader that threw.",
  );
}
