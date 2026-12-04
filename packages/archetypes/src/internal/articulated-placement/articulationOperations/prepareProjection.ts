import type { IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeArticulation } from "../../../core/AutoMovieArchetypeArticulation";

import { prepareModel } from "./prepareModel";
import type { IPosedState } from "./IPosedState";
import { copyMotion } from "./copyMotion";

/** Expose contact frames and owned motions for a resolved articulation state. */
export function prepareProjection(
  rest: AutoMovieArchetypeArticulation.IPosed,
  { byId, project }: ReturnType<typeof prepareModel>,
): (state: ReadonlyMap<string, number>) => AutoMovieArchetypeArticulation.IProjection {
  return (state): AutoMovieArchetypeArticulation.IProjection => {
    const selected: IPosedState = project(state);
    return {
      travels: selected.travels,
      motion: (contact) => copyMotion(selected.motion(byId.get(contact.id)!)),
      frame: (id: string): IAutoMovieTransform | undefined => {
        const place: number | undefined = byId.get(id);
        return place === undefined
          ? undefined
          : AutoMovieArchetypeFrame.move(
              selected.motion(place),
              rest.affordances[place]!.frame,
            );
      },
    };
  };
}
