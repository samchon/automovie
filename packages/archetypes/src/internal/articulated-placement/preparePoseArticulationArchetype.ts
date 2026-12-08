import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArticulationPosedState } from "./IArticulationPosedState";
import { prepareModelArticulation } from "./prepareModelArticulation";
import { prepareProjectionArticulation } from "./prepareProjectionArticulation";

/** Prepare a rest model's complete posed representation. */
export function preparePoseArticulationArchetype(
  archetype: string,
  rest: AutoMovieArchetypeArticulation.IPosed,
): AutoMovieArchetypeArticulation.IPreparedPose {
  const model = prepareModelArticulation(archetype, rest);
  let upright: IAutoMovieTransform | undefined;
  const partsAtRest = rest.parts.map((part) => {
    const owner: number | undefined = model.partOwners.get(part.id)?.place;
    return {
      part,
      owner,
      frame:
        owner === undefined
          ? undefined
          : (part.transform ??
            (upright ??= AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }))),
    };
  });
  const pose = (state: ReadonlyMap<string, number>): AutoMovieArchetypeArticulation.IResult => {
    const selected: IArticulationPosedState = model.project(state);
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
    return { parts, affordances, travels: selected.travels };
  };
  return Object.assign(pose, {
    project: prepareProjectionArticulation(rest, model),
  });
}
