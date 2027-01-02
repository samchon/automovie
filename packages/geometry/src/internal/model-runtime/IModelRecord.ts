import type {
  AutoMovieModelMaterial,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { ILineDrive } from "./ILineDrive";

/** Detached tables retained with one publication, independently of live source reads. */
export interface IModelRecord {
  readonly model: IAutoMovieCompiledModel;
  readonly scene: IAutoMovieModel;
  readonly sceneJointIds?: Readonly<Record<string, string>>;
  /** Geometry used for alignment where a drawing replaces the form, keyed by part ordinal. */
  readonly layoutGeometry?: ReadonlyMap<number, IAutoMovieCompiledModel["parts"][number]["geometry"]>;
  readonly features: IAutoMovieModelProducts["features"];
  readonly solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
  /** Solids that a channel changes. Absent, every pose keeps the shapes of `solids`. */
  readonly forms?: IAutoMovieModelProducts["forms"];
  readonly joints: IAutoMovieModelProducts["joints"];
  /** How a pose sets each joint that follows others. Absent, none does. */
  readonly laws?: readonly IJointLaw[];
  readonly drives?: Readonly<Record<string, ILineDrive>>;
  /** Retained source addresses of lines with requested clearance checks. */
  readonly linePaths?: Readonly<Record<string, readonly (string | number)[]>>;
  readonly sites: IAutoMovieModelProducts["sites"];
  readonly contacts: IAutoMovieModelProducts["contacts"];
  readonly links: Readonly<Record<string, string>>;
  /** The supplied links that cannot move, each with the link that carries it and its frame there. */
  readonly riders?: ReadonlyMap<string, IModelRecord.IRider>;
  readonly moments: Readonly<Record<string, IAutoMovieCombinePhysicalMassProperties.IPart>>;
  readonly unweighed: readonly string[];
  /** All materials named by a provider, including those on lines and sites without solids. */
  readonly substances?: IAutoMovieModelProducts["substances"];
  readonly rests?: AutoMovieModelMaterial;
  readonly statedRig?: IAutoMovieModelProducts.IStatedRig;
  /** When true, `model.properties.inertia` is deferred and resolved from `moments` on demand. */
  readonly deferredProperties?: boolean;
}

export namespace IModelRecord {
  /** A link that rides another one without moving in it. */
  export interface IRider {
    readonly link: string;
    readonly within: IAutoMovieRigidTransform;
  }
}
