import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArticulationPosedState } from "./IArticulationPosedState";
import { copyMotionArticulation } from "./copyMotionArticulation";
import { prepareModelArticulation } from "./prepareModelArticulation";

/** Expose contact frames and owned motions for a resolved articulation state. */
export function prepareProjectionArticulation(
  rest: AutoMovieArchetypeArticulation.IPosed,
  { byId, project }: ReturnType<typeof prepareModelArticulation>,
): (state: ReadonlyMap<string, number>) => AutoMovieArchetypeArticulation.IProjection {
  return (state): AutoMovieArchetypeArticulation.IProjection => {
    const selected: IArticulationPosedState = project(state);
    return {
      travels: selected.travels,
      motion: (contact) =>
        copyMotionArticulation(selected.motion(byId.get(contact.id)!)),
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
