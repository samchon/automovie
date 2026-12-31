import type { IAutoMoviePartSpace, IAutoMoviePartUse } from "@automovie/interface";

import type { IAutoMovieGeometryPartSpaceInput } from "../../model/IAutoMovieGeometryPartSpaceInput";
import type { ICachedAssembly } from "./ICachedAssembly";
import type { ICopyBindings } from "./ICopyBindings";
import type { ILayoutAnchors } from "./ILayoutAnchors";
import type { IOwn } from "./IOwn";
import type { ISpaceMemo } from "./ISpaceMemo";
import type { bindPartSpaceQuantities } from "./bindPartSpaceQuantities";

/** Dependency records of one immutable resolved space, retained only by its caller. */
export interface IPartSpacePreparation {
  readonly root: ISpaceMemo;
  readonly owns: Map<IAutoMoviePartSpace, IOwn>;
  readonly layoutAnchors: Map<IAutoMoviePartSpace, ILayoutAnchors>;
  readonly commonUses: Map<IAutoMoviePartUse, ICopyBindings>;
  readonly assemblies: Map<IAutoMoviePartUse, Map<string, ICachedAssembly>>;
  readonly pureScaleCache: bindPartSpaceQuantities.IPureScaleCache;
  readonly bindings: IAutoMovieGeometryPartSpaceInput["bindings"];
  readonly units: IAutoMovieGeometryPartSpaceInput["units"];
  readonly detail: IAutoMovieGeometryPartSpaceInput["detail"];
  readonly formsOf: IAutoMovieGeometryPartSpaceInput["formsOf"];
}
