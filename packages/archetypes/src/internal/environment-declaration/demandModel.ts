import type {
  IAutoMovieEnvironmentModelSource,
  IAutoMoviePartSlot,
} from "@automovie/interface";

/**
 * State what a place demands of the part that the caller puts into it, over what the
 * caller demands. A model that is no part has no public names to demand.
 */
export function demandModel(
  model: IAutoMovieEnvironmentModelSource,
  demand: IAutoMoviePartSlot.IDemand,
): IAutoMovieEnvironmentModelSource {
  if (!("part" in model)) return model;
  return {
    ...model,
    slot: { ...model.slot, demand: { ...model.slot?.demand, ...demand } },
  };
}
