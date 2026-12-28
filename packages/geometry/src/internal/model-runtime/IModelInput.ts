import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModelAnchor,
  IAutoMovieModelBend,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelEquation,
  IAutoMovieModelFit,
  IAutoMovieModelForming,
  IAutoMovieModelFragment,
  IAutoMovieModelJoint,
  IAutoMovieModelLight,
  IAutoMovieModelLine,
  IAutoMovieModelMirror,
  IAutoMovieModelOutput,
  IAutoMovieModelPhysics,
  IAutoMovieModelReader,
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
  IAutoMovieModelRig,
  IAutoMovieModelSite,
  IAutoMovieModelUnknown,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelDraw } from "../model-draw/IModelDraw";
import type { IModelMount } from "./IModelMount";
import type { IModelRecord } from "./IModelRecord";

export interface IModelInput extends IModelDraw {
  readonly id: string;
  readonly name: string;
  readonly family: string;
  readonly parts: readonly IAutoMovieModelElement[];
  readonly drawings?: readonly IAutoMovieModelDrawing[];
  readonly partIndices?: readonly number[];
  /** Declaration ordinals of the entries kept in each list that lost some. */
  readonly indices?: Readonly<Partial<Record<
    | "bends"
    | "connections"
    | "drawings"
    | "equations"
    | "fits"
    | "formings"
    | "fragments"
    | "joints"
    | "lights"
    | "lines"
    | "mirrors"
    | "outputs"
    | "relations"
    | "repeats"
    | "sites"
    | "unknowns",
    readonly number[]
  >>>;
  /** Parts that could not be read, with the finding that says why. */
  readonly left?: readonly { readonly part: string; readonly cause?: Finding }[];
  /** The stated mass could not be read. Nothing is weighed by its volume in place of it. */
  readonly unweighed?: true;
  /** Child products by declaration ordinal, before repeat expansion. */
  readonly assemblies?: Readonly<Record<number, IModelRecord>>;
  readonly connections: readonly IAutoMovieModelConnection[];
  readonly fits?: readonly IAutoMovieModelFit[];
  readonly unknowns?: readonly IAutoMovieModelUnknown[];
  readonly equations?: readonly IAutoMovieModelEquation[];
  readonly joints: readonly IAutoMovieModelJoint[];
  readonly repeats?: readonly IAutoMovieModelRepeat[];
  readonly mirrors?: readonly IAutoMovieModelMirror[];
  readonly bends?: readonly IAutoMovieModelBend[];
  readonly formings?: readonly IAutoMovieModelForming[];
  readonly relations?: readonly IAutoMovieModelRelation[];
  readonly sites: readonly IAutoMovieModelSite[];
  readonly lines: readonly IAutoMovieModelLine[];
  readonly materials: readonly IAutoMovieMaterial[];
  readonly images: readonly IAutoMovieImage[];
  readonly fragments: readonly IAutoMovieModelFragment[];
  readonly physics: IAutoMovieModelPhysics | null;
  /** Whether its lowest point comes to the floor, or that of the parts that it names. */
  readonly stands: boolean | readonly string[];
  readonly mount?: IAutoMovieTransform;
  /** What the mounted model moves away from until it keeps a gap. */
  readonly clear?: IModelMount.IClear;
  readonly origin?: IAutoMovieModelAnchor;
  readonly rig?: IAutoMovieModelRig;
  readonly lights?: readonly IAutoMovieModelLight[];
  readonly outputs?: readonly IAutoMovieModelOutput.IDeclared[];
  readonly correction?: IAutoMovieModelDeclaration.IMassBound;
}

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
