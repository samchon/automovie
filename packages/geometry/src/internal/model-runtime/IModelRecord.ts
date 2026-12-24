import type {
  AutoMovieModelMaterial,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelVehicle,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { ILineDrive } from "./ILineDrive";

/** Detached tables retained with one publication, independently of live source reads. */
export interface IModelRecord {
  readonly key: string;
  readonly model: IAutoMovieCompiledModel;
  readonly scene: IAutoMovieModel;
  readonly features: IAutoMovieModelProducts["features"];
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
  readonly joints: IAutoMovieModelProducts["joints"];
  readonly drives?: Readonly<Record<string, ILineDrive>>;
  readonly sites: IAutoMovieModelProducts["sites"];
  readonly contacts: IAutoMovieModelProducts["contacts"];
  readonly links: Readonly<Record<string, string>>;
  readonly moments: Readonly<Record<string, IAutoMovieCombinePhysicalMassProperties.IPart>>;
  readonly unweighed: readonly string[];
  readonly runningGear?: IAutoMovieModelProducts["runningGear"];
  readonly rests?: AutoMovieModelMaterial;
  readonly statedRig?: IAutoMovieModelProducts.IStatedRig;
  readonly vehicle?: IAutoMovieModelVehicle;
}
