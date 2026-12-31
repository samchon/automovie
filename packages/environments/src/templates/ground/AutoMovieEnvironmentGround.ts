import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentEntryPlaced,
  IAutoMovieEnvironmentGroundPoint,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentPlace,
  IAutoMovieEnvironmentTerrain,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareGround } from "../../internal/templates/declareGround";
import type { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";

export namespace AutoMovieEnvironmentGround {
  export interface ILandmark {
    /** Its own ground point. Conditions that exclude each other do not let two landmarks share an id. */
    readonly point: IAutoMovieEnvironmentGroundPoint;
    readonly content: IAutoMovieEnvironmentEntryPlaced["content"];
    readonly by?: IAutoMovieEnvironmentPlace["by"];

    /** Conditions under which the object stands. The ground point stays without it. */
    readonly when?: IAutoMovieEnvironmentEntryPlaced["when"];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** The frame carries the terrain, its paths and every landmark together. */
  export interface IProps
    extends Pick<AutoMovieEnvironmentSite.ILayoutSpaceBase, "id" | "frame" | "axes" | "choices" | "location"> {
    readonly seed?: number;
    readonly terrain: Omit<IAutoMovieEnvironmentTerrain, "type" | "paths" | "amenities">;
    readonly paths: readonly IAutoMovieEnvironmentPath[];
    readonly landmarks: readonly ILandmark[];
  }

  /**
   * Anchor each landmark at `["ground", "amenities", point.id]`.
   *
   * The terrain entry owns the name `ground`. Each supplied object occupies
   * its point's literal id beside that entry.
   */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareGround(props);
  }
}
