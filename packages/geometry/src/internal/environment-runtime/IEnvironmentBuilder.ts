import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IModelBoxes } from "./IModelBoxes";

export interface IEnvironmentBuilder extends IModelBoxes {
  readonly state: IEnvironmentState;
  /** Enclosing layer frame when non-upright; absent for upright world-Y layers. */
  readonly layerFrame?: IAutoMovieRigidTransform;
  /** What the draws of the environment start from. */
  readonly seed: number | undefined;
  /** The same turn of unit length, told where it is another. */
  unit(
    frame: IAutoMovieRigidTransform,
    segments: readonly (string | number)[],
  ): IAutoMovieRigidTransform;
  record(placement: IAutoMovieEnvironment.IPlacement): void;
  readonly rooms: Pick<Map<string, IAutoMovieVector3[][]>, "get" | "set">;
  /** World-space cells shared by the mass hosts of each swept space in this layout. */
  sweepCuts?: Map<string, () => IAutoMovieVector3[][]>;
  readonly landings: Pick<Map<string, string>, "get" | "set">;
  /** Qualified installed opening to its forwarded joints. The parent owns the one physical model. */
  readonly installations?: ReadonlyMap<string, readonly string[]>;
  readonly footprints: Pick<Map<string, {
    boundary: IAutoMovieVector3[];
    holes: IAutoMovieVector3[][];
  }[]>, "get" | "set">;
  readonly terrainCuts?: (
    id: string, frame: IAutoMovieRigidTransform,
  ) => readonly (readonly IAutoMovieVector3[])[];
  /** What the contents tie together, by paths from the entries, and where each states it. */
  readonly couplings: { readonly coupling: IAutoMovieEnvironmentCoupling.IResolved; readonly segments: readonly (string | number)[] }[];
  /** Tell what is drawn otherwise than declared, and go on. */
  report(fault: EnvironmentFault): void;
  /** Leave out what `operation` cannot finish and report why, at `segments` where it names no place. */
  attempt<Value>(
    segments: readonly (string | number)[],
    operation: () => Value,
  ): Value | undefined;
  modelSites(
    model: IEnvironmentInput.IModel,
  ): ReadonlyMap<string, IAutoMovieRigidTransform>;
  /** Sampled model at this occurrence, before applying any default opening pose. */
  readonly poseAt?: (
    path: IAutoMovieEnvironmentAnchor["path"], model: IEnvironmentInput.IModel,
  ) => IEnvironmentInput.IModel | undefined;
  /** Sampled car coordinate and frame before testing which stops it serves. */
  readonly postureAt?: (path: IAutoMovieEnvironmentAnchor["path"]) => IEnvironmentInput.IPosture | undefined;
  sites(
    path: IAutoMovieEnvironmentAnchor["path"],
    frame: IAutoMovieRigidTransform,
    model: IEnvironmentInput.IModel,
  ): void;
  qualify(path: IAutoMovieEnvironmentAnchor["path"]): string;
  /** Occurrence address in the environment's path space, matching instanced draw paths. */
  address(path: IAutoMovieEnvironmentAnchor["path"]): string;
  anchor(path: IAutoMovieEnvironmentAnchor["path"]): IAutoMovieRigidTransform;
  publish(
    path: IAutoMovieEnvironmentAnchor["path"],
    frame: IAutoMovieRigidTransform,
  ): void;
  lookup(
    id: string,
    source: IAutoMovieEnvironmentModelSource,
  ): IEnvironmentInput.IModel;
  space(
    id: string,
    path: IAutoMovieEnvironmentAnchor["path"],
    patches: IEnvironmentState.IPatch[],
    frame?: IAutoMovieRigidTransform | null,
  ): void;
  built(path: IAutoMovieEnvironmentAnchor["path"], frame: IAutoMovieRigidTransform, model: IAutoMovieModel,
    shapes: readonly IAutoMoviePhysicalShape[], material?: AutoMovieModelMaterial,
    release?: IAutoMovieEnvironment.IPlacement["release"]): void;
  place(path: IAutoMovieEnvironmentAnchor["path"], frame: IAutoMovieRigidTransform, model: IEnvironmentInput.IModel,
    prop?: IAutoMovieEnvironmentObject["prop"], iterations?: readonly number[], moving?: boolean, part?: boolean): void;
}
