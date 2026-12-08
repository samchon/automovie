import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePlanPhysicalContactTargets,
} from "@automovie/interface";

export type CoupledTargetDependenciesMember = {
  readonly body: string;
  readonly bones: readonly string[];
  readonly profile: IAutoMoviePhysicalProfile;
  readonly plan: Pick<IAutoMoviePlanPhysicalContactTargets.IInput, "bindings">;
};
