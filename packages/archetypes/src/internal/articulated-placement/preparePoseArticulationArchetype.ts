import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArticulationPosedState } from "./IArticulationPosedState";
import { copyMotionArticulation } from "./copyMotionArticulation";
import { prepareModelArticulation } from "./prepareModelArticulation";
import { prepareProjectionArticulation } from "./prepareProjectionArticulation";

const EMPTY_TRAVELS: ReadonlyMap<string, number> = new Map();

/** Prepare a rest model's complete posed representation. */
export function preparePoseArticulationArchetype(
  archetype: string,
  rest: AutoMovieArchetypeArticulation.IPosed,
): AutoMovieArchetypeArticulation.IPreparedPose {
  const hasArticulations: boolean = rest.affordances.some(
    (contact: IAutoMovieAffordance): boolean =>
      AutoMovieArchetypeArticulation.KINDS.includes(contact.kind),
  );
  if (!hasArticulations) {
    const pose = (
      state: ReadonlyMap<string, number>,
    ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeArticulation.IResult> => {
      if (state.size > 0) {
        const refused = prepareModelArticulation(archetype, rest).project(state);
        if (!refused.success) return refused;
      }
      return {
        success: true,
        value: {
          parts: [...rest.parts],
          affordances: [...rest.affordances],
          travels: EMPTY_TRAVELS,
        },
      };
    };
    const project: AutoMovieArchetypeArticulation.Project = (state) => {
      if (state.size > 0) {
        const refused = prepareModelArticulation(archetype, rest).project(state);
        if (!refused.success) return refused;
      }
      const value: AutoMovieArchetypeArticulation.IProjection = {
        travels: EMPTY_TRAVELS,
        motion: () => copyMotionArticulation(AutoMovieArchetypeFrame.STILL),
        frame: (id: string): IAutoMovieTransform | undefined => {
          const found: IAutoMovieAffordance | undefined = rest.affordances.find(
            (contact: IAutoMovieAffordance): boolean => contact.id === id,
          );
          return found === undefined
            ? undefined
            : AutoMovieArchetypeFrame.copy(found.frame);
        },
      };
      return { success: true, value };
    };
    return Object.assign(pose, { project });
  }
  const model = prepareModelArticulation(archetype, rest);
  const upright: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 });
  const partsAtRest = rest.parts.map((part) => {
    const owner: number | undefined = model.partOwners.get(part.id)?.place;
    return {
      part,
      owner,
      frame:
        owner === undefined
          ? undefined
          : (part.transform ?? upright),
    };
  });
  const pose = (state: ReadonlyMap<string, number>): AutoMovieArchetype.IAdmission<AutoMovieArchetypeArticulation.IResult> => {
    const result = model.project(state);
    if (!result.success) return result;
    const selected: IArticulationPosedState = result.value;
    const affordances: IAutoMovieAffordance[] = rest.affordances.map(
      (a, place) => ({
        ...a,
        frame: AutoMovieArchetypeFrame.move(selected.motion(place), a.frame),
      }),
    );
    const parts: IAutoMovieModelPart[] = partsAtRest.map(
      ({ part, owner, frame }) =>
        owner === undefined || frame === undefined
          ? part
          : {
              ...part,
              transform: AutoMovieArchetypeFrame.move(
                selected.motion(owner),
                frame,
              ),
            },
    );
    return { success: true, value: { parts, affordances, travels: selected.travels } };
  };
  return Object.assign(pose, {
    project: prepareProjectionArticulation(rest, model),
  });
}
