import type {
  AutoMovieModelMaterial, IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentModelSource, IAutoMovieEnvironmentObject,
  IAutoMovieModel, IAutoMoviePhysicalShape, IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";

export interface IEnvironmentBuilder {
  readonly state: IEnvironmentState;
  qualify(path: IAutoMovieEnvironmentAnchor["path"]): string;
  anchor(path: IAutoMovieEnvironmentAnchor["path"]): IAutoMovieRigidTransform;
  publish(path: IAutoMovieEnvironmentAnchor["path"], frame: IAutoMovieRigidTransform): void;
  lookup(id: string, source: IAutoMovieEnvironmentModelSource): IEnvironmentInput.IModel;
  space(id: string, path: IAutoMovieEnvironmentAnchor["path"], patches: IEnvironmentState.IPatch[]): void;
  built(path: IAutoMovieEnvironmentAnchor["path"], frame: IAutoMovieRigidTransform, model: IAutoMovieModel,
    shapes: readonly IAutoMoviePhysicalShape[], material?: AutoMovieModelMaterial): void;
  place(path: IAutoMovieEnvironmentAnchor["path"], frame: IAutoMovieRigidTransform, model: IEnvironmentInput.IModel,
    prop?: IAutoMovieEnvironmentObject["prop"], iterations?: readonly number[]): void;
}
