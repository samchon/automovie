import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";

/** Create a still capture of the named models, preserving their authored order. */
export function createStillArchetypeCaptureSubject(
  members: Record<string, AutoMovieArchetype>,
  placements: Readonly<Partial<Record<string, IAutoMovieTransform>>> = {},
): IArchetypeCaptureSubject {
  return {
    members: Object.entries(members).map(
      ([name, archetype]: [
        string,
        AutoMovieArchetype,
      ]): IArchetypeCaptureMember => ({
        name,
        archetype,
        placement: placements[name],
      }),
    ),
  };
}
