import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieSolidMeshConstraints } from "./IAutoMovieSolidMeshConstraints";
import type { IAutoMovieSolidMeshPlanConstructionError } from "../errors/IAutoMovieSolidMeshPlanConstructionError";
import type { IAutoMovieSolidMeshPlanPartitionError } from "../errors/IAutoMovieSolidMeshPlanPartitionError";

/** Data and callback contracts shared by the SolidMeshPlan operations. */
export namespace IAutoMovieSolidMeshPlan {
  /**
   * An oriented triangle, with its actual native-cover occurrence at each
   * corner.
   */
  export interface ITriangle {
    /** Original shared mesh indices in positive native-chart order. */
    vertices: [number, number, number];

    /** Integer phase periods added at each corner, beginning at zero. */
    lifts: [number, number, number];
  }

  /** A completed index plan and the original constraints' subdivision history. */
  export interface IPlan {
    /** Positive native-chart triangle occurrences. */
    triangles: IAutoMovieSolidMeshPlan.ITriangle[];
    /** Subdivided original constraints with source-edge provenance. */
    constraints: IAutoMovieSolidMeshConstraints.IEdge[];
  }

  /**
   * What `AutoMovieEngineSolidMeshPlan.triangulate` returns: the plan, or a
   * refusal whose `type` tells a planned triangle that left the kept source
   * partition from every other construction failure.
   */
  export type IResult = IAutoMovieResult.ISuccess<IPlan, IError> | IAutoMovieResult.IFailure<null, IError>;

  /** The geometric cause of an inadmissible triangle or construction. */
  export type IError =
    | IAutoMovieSolidMeshPlanConstructionError
    | IAutoMovieSolidMeshPlanPartitionError;
}
