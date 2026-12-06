import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";

/** Create a still capture of the named models, preserving their authored order. */
export function createStillArchetypeCaptureSubject(
  members: Record<string, AutoMovieArchetype>,
): IArchetypeCaptureSubject {
  return {
    members: Object.entries(members).map(
      ([name, archetype]: [
        string,
        AutoMovieArchetype,
      ]): IArchetypeCaptureMember => ({
        name,
        reference: archetype,
        at: () => ({ archetype }),
      }),
    ),
  };
}
