import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { ArchetypeFocusReader } from "./ArchetypeFocusReader";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import type { IArchetypeCaptureMemberRead } from "./IArchetypeCaptureMemberRead";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";

/**
 * Create a still capture of the named models, preserving their authored order.
 * Members offer close views through the one `focus` reader when it is given.
 */
export function createStillArchetypeCaptureSubject(
  members: Record<string, AutoMovieArchetype>,
  placements: Readonly<Partial<Record<string, IAutoMovieTransform>>> = {},
  focus?: ArchetypeFocusReader,
): IArchetypeCaptureSubject {
  return {
    members: Object.entries(members).map(
      ([name, archetype]: [
        string,
        AutoMovieArchetype,
      ]): IArchetypeCaptureMember => {
        const placement: IAutoMovieTransform | undefined = placements[name];
        const read: IArchetypeCaptureMemberRead =
          placement === undefined ? { archetype } : { archetype, placement };
        return {
          name,
          reference: archetype,
          at: () => read,
          ...(focus === undefined ? {} : { focus }),
        };
      },
    ),
  };
}
