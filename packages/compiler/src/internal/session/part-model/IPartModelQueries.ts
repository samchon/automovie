import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
  IAutoMoviePhysicalShape,
  IAutoMoviePreparedModelReader,
  IAutoMovieResult,
  IAutoMovieSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "../../rig-reading/IMadeRig";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartOpeningKey } from "./IPartOpeningKey";
import type { IPartSpaceKey } from "./IPartSpaceKey";
import type { openingBlockers } from "./openingBlockers";

/** Registered incremental queries shared by `compiler.parts`, `model`, `environment` and `staging`. */
export interface IPartModelQueries {
  /** Read the selected root and its resolved quantities without drawing a surface. */
  readonly boundRoot: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMoviePartUse,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMoviePartUse | null
  >;

  readonly publish: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
    service: IAutoMovieCompilerModel,
  ) => IAutoMovieResult<
    IAutoMovieModelPublication,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelPublication | null
  >;
  readonly prepare: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
    request: IAutoMoviePreparedModelReader.IPartRequest,
    service: IAutoMovieCompilerModel | undefined,
  ) => IAutoMovieResult<
    IAutoMoviePreparedModelReader,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMoviePreparedModelReader | null
  >;

  readonly law: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
    type: "beams" | "frictions" | "acoustic" | "relations" | "fits",
  ) => IAutoMovieResult<
    IPartLawProduct,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IPartLawProduct | null
  >;

  /** The passage reader prepared with the blockers of this opening. */
  readonly preparePassage: ReturnType<typeof openingBlockers>["prepare"];

  readonly rig: (
    context: IAutoMovieCompilerQueryContext,
    compiled: IAutoMovieGeometryPartCompiled,
    fills?: IAutoMovieModelProducts["fills"],
  ) => IAutoMovieStagingResult<IMadeRig, IMadeRig>;

  readonly compile: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
    mass?: "omit" | "body" | "model",
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartCompiled | null
  >;
  readonly appearance: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieModel,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModel | null
  >;

  /** Realized surfaces and link bindings, before applying finishes or aggregating body mass. */
  readonly drawing: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IPartDrawing,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IPartDrawing | null
  >;

  /** Measured carried content mass tables for every filled room of a part model. */
  readonly fills: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieModelProducts["fills"],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelProducts["fills"] | null
  >;

  /** Axis-aligned rest extent of a compiled part model's scene parts. */
  readonly restExtent: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieModelProducts.IExtent | null,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelProducts.IExtent | null
  >;

  /** Named contact and passage sites in carrying link frames. */
  readonly sites: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    readonly IAutoMovieSite[],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    readonly IAutoMovieSite[] | null
  >;

  /** Independent freedom count per articulated joint without finishing mass. */
  readonly freedoms: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartModelKey,
  ) => IAutoMovieResult<
    IAutoMovieModelProducts["freedoms"],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelProducts["freedoms"] | null
  >;

  /** Place the parts of a space and install its openings. */
  readonly space: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartSpaceKey,
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartSpaceCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartSpaceCompiled | null
  >;

  /** Compile a single inline or referenced part use placed in an environment entry. */
  readonly partUse: (
    context: IAutoMovieCompilerQueryContext,
    key: {
      readonly id: string;
      readonly use: IAutoMoviePartUse;
      readonly scope?: readonly IAutoMovieCompilerOwner[];
      readonly seed?: number;
    },
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartCompiled | null
  >;

  /** Placed space solids whose XY bounds can overlap one named opening's passage. */
  readonly openingBlockers: (
    context: IAutoMovieCompilerQueryContext,
    key: IPartOpeningKey,
  ) => IAutoMovieResult<
    readonly IAutoMoviePhysicalShape[],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    readonly IAutoMoviePhysicalShape[] | null
  >;
}

type IPartLawProduct = IAutoMovieModelProducts["beams" | "frictions" | "acoustic" | "relations" | "fits"];

interface IPartDrawing {
  readonly scene: IAutoMovieModel;
  readonly joints: IAutoMovieGeometryPartCompiled["joints"];
  readonly fixedParts: IAutoMovieGeometryPartCompiled["fixedParts"];
  readonly lines: IAutoMovieGeometryPartCompiled["model"]["spans"];
}
