import type {
  IAutoMovieAffordance,
  IAutoMovieEntity,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { ContentDemand } from "./ContentDemand";
import type { IModelRecord } from "./IModelRecord";

/**
 * What each computed product of a model reads, and nothing else. No id, name or look of
 * the model is in it. Models that are alike in what a product reads share its answer, and
 * a change of anything else leaves the answer standing.
 */
export interface IModelContents extends Record<ContentDemand["type"], object> {
  readonly drivenParts: IModelContents.IDrive;
  readonly jointMoment: Omit<IModelContents.IDrive, "joints"> & Pick<IModelRecord, "joints" | "moments">;
  readonly jointResistance: Omit<IModelContents["jointMoment"], "affordances"> & {
    readonly affordances: readonly Pick<IAutoMovieAffordance, "follows" | "frame" | "id">[];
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
    readonly affordances: readonly Pick<IAutoMovieAffordance, "follows" | "id">[];
    readonly partIds: readonly string[];
  }
}
