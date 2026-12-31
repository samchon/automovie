import type {
  IAutoMovieEntity,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { ContentDemand } from "./ContentDemand";
import type { IModelRecord } from "./IModelRecord";
import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";

/**
 * What each computed product of a model reads, and nothing else. No id, name or look of
 * the model is in it. Models that are alike in what a product reads share its answer, and
 * a change of anything else leaves the answer standing.
 */
export interface IModelContents extends Record<ContentDemand["type"], object> {
  readonly drivenParts: IModelContents.IDrive;
  readonly jointMoment: Omit<IModelContents.IDrive, "joints"> & Pick<IModelRecord, "joints" | "moments">;
  readonly jointResistance: IModelContents["jointMoment"] & {
    readonly affordances: readonly Pick<IAutoMovieModelPlace, "frame" | "id">[];
  };
  readonly moment: Pick<IModelRecord, "moments">;
  readonly restExtent: { readonly parts: readonly Pick<IAutoMovieModelPart, "geometry" | "id" | "transform">[] };
  readonly restLinks: {
    readonly root: IAutoMovieEntity.IRoot | null;
    readonly joints: readonly Pick<IModelRecord["joints"][number], "id" | "parent" | "rest">[];
  };
}
export namespace IModelContents {
  /** What moves with what. */
  export interface IDrive extends Pick<IModelRecord, "links"> {
    readonly joints: readonly Pick<IModelRecord["joints"][number], "id" | "parent">[];
    readonly laws: readonly IJointLaw[];
    readonly poseCouplings?: readonly Pick<IStatedPoseCoupling, "id" | "leader">[];
    readonly partIds: readonly string[];
  }
}
