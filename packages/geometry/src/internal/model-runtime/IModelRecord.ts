import type {
  AutoMovieModelMaterial,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { ILineDrive } from "./ILineDrive";

/** Detached tables retained with one publication, independently of live source reads. */
export interface IModelRecord {
  readonly key: string;
  readonly model: IAutoMovieCompiledModel;
  readonly scene: IAutoMovieModel;
  readonly features: IAutoMovieModelProducts["features"];
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
  readonly joints: IAutoMovieModelProducts["joints"];
  /** How a pose sets each joint that follows others. Absent, none does. */
  readonly laws?: readonly IJointLaw[];
  readonly drives?: Readonly<Record<string, ILineDrive>>;
  /** Retained source addresses of lines with requested clearance checks. */
  readonly linePaths?: Readonly<Record<string, readonly (string | number)[]>>;
  readonly sites: IAutoMovieModelProducts["sites"];
  readonly contacts: IAutoMovieModelProducts["contacts"];
  readonly links: Readonly<Record<string, string>>;
  readonly moments: Readonly<Record<string, IAutoMovieCombinePhysicalMassProperties.IPart>>;
  readonly unweighed: readonly string[];
  readonly rests?: AutoMovieModelMaterial;
  readonly statedRig?: IAutoMovieModelProducts.IStatedRig;
}
