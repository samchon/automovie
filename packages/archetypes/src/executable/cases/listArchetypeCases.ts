import type { IArchetypeCase } from "./IArchetypeCase";
import * as files from "./index";
import { joinArchetypeCases } from "./internal/joinArchetypeCases";

/**
 * Every model case that states a promise, by name.
 *
 * Each family keeps its cases in a file of its own in this folder, named
 * `<family>Cases.ts`, and `index.ts` exports that file. Begin a case's name with
 * its family's. `archetypeCaptureCatalog` draws the same cases.
 */
export function listArchetypeCases(): Readonly<Record<string, IArchetypeCase>> {
  return joinArchetypeCases(Object.values(files));
}
