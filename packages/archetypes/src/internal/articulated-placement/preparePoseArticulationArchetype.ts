import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IArticulationPosedState } from "./IArticulationPosedState";
import type { IPreparedModelArticulation } from "./IPreparedModelArticulation";
import { copyMotionArticulation } from "./copyMotionArticulation";
import { prepareModelArticulation } from "./prepareModelArticulation";
import { prepareProjectionArticulation } from "./prepareProjectionArticulation";

const EMPTY_TRAVELS: ReadonlyMap<string, number> = new Map();

/** Prepare a rest model's complete posed representation. */
export function preparePoseArticulationArchetype(
  archetype: string,
  rest: AutoMovieArchetypeArticulation.IPosed,
  restTravels?: ReadonlyMap<string, number>,
  articulation?: IPreparedModelArticulation,
): AutoMovieArchetypeArticulation.IPreparedPose {
  const articulated: IAutoMovieAffordance["kind"][] =
    AutoMovieArchetypeArticulation.kinds();
  const hasArticulations: boolean = rest.affordances.some(
    (contact: IAutoMovieAffordance): boolean =>
      articulated.includes(contact.kind),
  );
  const zero = (n: number): number => (n === 0 ? 0 : n);
  const canonicalAffordances = (
    list: readonly IAutoMovieAffordance[],
  ): IAutoMovieAffordance[] =>
    list.map((a: IAutoMovieAffordance): IAutoMovieAffordance => {
      const f: IAutoMovieTransform = a.frame;
      return {
        ...a,
        frame: {
          translation: {
            x: zero(f.translation.x),
            y: zero(f.translation.y),
            z: zero(f.translation.z),
          },
          rotation: {
            x: zero(f.rotation.x),
            y: zero(f.rotation.y),
            z: zero(f.rotation.z),
            w: zero(f.rotation.w),
          },
          scale: {
            x: zero(f.scale.x),
            y: zero(f.scale.y),
            z: zero(f.scale.z),
          },
        },
      };
    });
  if (!hasArticulations) {
    const pose = (
      state: ReadonlyMap<string, number>,
    ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeArticulation.IResult> => {
      if (state.size > 0) {
        const refused = prepareModelArticulation(archetype, rest).project(
          state,
        );
        if (!refused.success) return refused;
      }
      return {
        success: true,
        value: {
          parts: [...rest.parts],
          affordances: canonicalAffordances(rest.affordances),
          travels: EMPTY_TRAVELS,
        },
      };
    };
    const project: AutoMovieArchetypeArticulation.Project = (state) => {
      if (state.size > 0) {
        const refused = prepareModelArticulation(archetype, rest).project(
          state,
        );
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
  const upright: IAutoMovieTransform = AutoMovieArchetypeFrame.upright({
    x: 0,
    y: 0,
    z: 0,
  });
  let prepared:
    | {
        readonly model: ReturnType<typeof prepareModelArticulation>;
        readonly partsAtRest: readonly {
          readonly part: IAutoMovieModelPart;
          readonly owner: number | undefined;
          readonly frame: IAutoMovieTransform | undefined;
        }[];
        readonly project: AutoMovieArchetypeArticulation.Project;
      }
    | undefined;
  function ensurePrepared() {
    if (prepared !== undefined) return prepared;
    // The contact declarations determine owners and travel laws. Only the
    // publication owns these parts, so bind their current geometry here.
    const model: IPreparedModelArticulation = articulation ?? prepareModelArticulation(archetype, rest);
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
    prepared = {
      model,
      partsAtRest,
      project: prepareProjectionArticulation(rest, model),
    };
    return prepared;
  }
  // On initial construction (`restTravels === undefined`), build eagerly so
  // invalid articulation graphs fail immediately; on an already-admitted
  // `reposed()` model whose rest travels are all zero, defer until non-rest
  // articulation or projection is actually requested.
  if (restTravels === undefined) ensurePrepared();
  const pose = (state: ReadonlyMap<string, number>): AutoMovieArchetype.IAdmission<AutoMovieArchetypeArticulation.IResult> => {
    if (state.size === 0 && restTravels !== undefined) {
      return {
        success: true,
        value: {
          parts: [...rest.parts],
          affordances: canonicalAffordances(rest.affordances),
          travels: restTravels,
        },
      };
    }
    const { model, partsAtRest } = ensurePrepared();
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
    return {
      success: true,
      value: { parts, affordances, travels: selected.travels },
    };
  };
  const project: AutoMovieArchetypeArticulation.Project = (state) =>
    ensurePrepared().project(state);
  return Object.assign(pose, { project });
}
