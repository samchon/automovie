import type {
  IAutoMovieArchetypeError,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
} from "@automovie/interface";

import { readFilmPropModel } from "./readFilmPropModel";

/**
 * Bind a staged prop to its model's joints: the model posed at stated travels,
 * and the one-site reader its articulation adapter prepares. A reader the prop
 * states for itself stays.
 *
 * @param prop The staged prop.
 * @returns The prop with its model's articulation, and the model's posing
 *   reader, which a declared movement poses the prop by.
 */
export function bindFilmPropJoints(prop: IAutoMovieMotionHumanProp): {
  prop: IAutoMovieMotionHumanProp;
  posed: IFilmPropPosing | undefined;
} {
  const { model }: IAutoMovieMotionHumanProp = prop;
  const posed: IFilmPropPosing | undefined =
    model?.articulate === undefined
      ? undefined
      : (
          state: Readonly<Record<string, number>>,
        ): IAutoMovieMotionHumanProp.ArticulationResult => {
          const result:
            | IAutoMovieMotionHumanObject.IModel
            | IAutoMovieResult<
                IAutoMovieMotionHumanObject.IModel,
                IAutoMovieArchetypeError
              > = model.articulate!(state);
          return "success" in result
            ? { ...result, value: readFilmPropModel(result.value) }
            : { success: true, value: readFilmPropModel(result) };
        };
  if (prop.articulate !== undefined) return { prop, posed };
  // A model that declares no articulation has no site that moves, even where
  // a uniform adapter exposes the reader (`IAutoMovieMotionHumanProp.hasArticulations`).
  const site: IAutoMovieMotionHumanProp["articulateSite"] =
    model?.hasArticulations === false
      ? undefined
      : model?.prepareArticulateSite?.();
  return {
    posed,
    prop:
      posed === undefined
        ? prop.articulateSite === undefined && site !== undefined
          ? { ...prop, articulateSite: site }
          : prop
        : {
            ...prop,
            articulate: Object.assign(
              (
                state: Readonly<Record<string, number>>,
              ): IAutoMovieMotionHumanProp.ArticulationResult => posed(state),
              site === undefined ? {} : { site },
            ),
          },
  };
}

/** A model posed at stated travels, with its admission findings. */
type IFilmPropPosing = (
  state: Readonly<Record<string, number>>,
) => IAutoMovieMotionHumanProp.ArticulationResult;
