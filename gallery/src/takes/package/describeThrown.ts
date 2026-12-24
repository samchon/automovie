import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

/** Describe a thrown value with the operation that received it. */
export function describeThrown(error: unknown, operation: string): string {
  if (ArchetypeRegistry.isArchetypeError(error))
    return ArchetypeRegistry.describeError(error);
  if (error instanceof Error) return error.message;
  let detail: string;
  try {
    detail = String(error).split(/\r?\n/u, 1)[0]!;
  } catch {
    detail = "the value has no text representation";
  }
  return `A non-Error ${typeof error} was thrown while ${operation}: ${detail}`;
}
