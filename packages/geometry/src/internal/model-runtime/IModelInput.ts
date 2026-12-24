import type {
  IAutoMovieImage, IAutoMovieMaterial, IAutoMovieModelAnchor, IAutoMovieModelBend, IAutoMovieModelConnection,
  IAutoMovieModelDeclaration, IAutoMovieModelElement, IAutoMovieModelEntity,
  IAutoMovieModelFragment, IAutoMovieModelJoint, IAutoMovieModelLine, IAutoMovieModelPhysics,
  IAutoMovieModelRelation, IAutoMovieModelRepeat, IAutoMovieModelSite, IAutoMovieModelVehicle, IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelDraw } from "../model-draw/IModelDraw";
import type { IModelRecord } from "./IModelRecord";

export interface IModelInput extends IModelDraw {
  readonly id: string;
  readonly name: string;
  readonly family: string;
  readonly parts: readonly IAutoMovieModelElement[];
  readonly partIndices?: readonly number[];
  /** Child products by declaration ordinal, before repeat expansion. */
  readonly assemblies?: Readonly<Record<number, IModelRecord>>;
  readonly connections: readonly IAutoMovieModelConnection[];
  readonly joints: readonly IAutoMovieModelJoint[];
  readonly repeats?: readonly IAutoMovieModelRepeat[];
  readonly bends?: readonly IAutoMovieModelBend[];
  readonly relations?: readonly IAutoMovieModelRelation[];
  readonly sites: readonly IAutoMovieModelSite[];
  readonly lines: readonly IAutoMovieModelLine[];
  readonly materials: readonly IAutoMovieMaterial[];
  readonly images: readonly IAutoMovieImage[];
  readonly fragments: readonly IAutoMovieModelFragment[];
  readonly physics: IAutoMovieModelPhysics | null;
  readonly stands: boolean;
  readonly mount?: IAutoMovieTransform;
  readonly origin?: IAutoMovieModelAnchor;
  readonly entity?: IAutoMovieModelEntity;
  readonly runningGear?: IAutoMovieModelVehicle;
  readonly correction?: IAutoMovieModelDeclaration.IMassBound;
}
