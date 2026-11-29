import type { AutoMovieVector2Tuple } from "../geometry/AutoMovieVector2Tuple";
import type { IAutoMovieSolidMeshConstraints } from "./IAutoMovieSolidMeshConstraints";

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
    /** Positive native-chart triangle occurrences. */ triangles: IAutoMovieSolidMeshPlan.ITriangle[];
    /** Subdivided original constraints with source-edge provenance. */ constraints: IAutoMovieSolidMeshConstraints.IEdge[];
  }

  /**
   * What `AutoMovieEngineSolidMeshPlan.triangulate` returns: the plan, or a
   * refusal whose `type` tells a planned triangle that left the kept source
   * partition from every other construction failure.
   */
  export type IResult = ISuccess | IPartitionRefusal | IConstructionRefusal;

  /** A completed plan. */
  export interface ISuccess {
    /** The plan was made. */
    success: true;

    /** The plan. */
    value: IPlan;
  }

  /**
   * A planned triangle whose interior probe the keep predicate refused, so the
   * plan would cover a part of the chart outside the kept source partition.
   */
  export interface IPartitionRefusal {
    /** No plan was made. */
    success: false;

    /** Discriminant: a triangle left the kept source partition. */
    type: "partition";

    /** The refused triangle, its cover and probe, as text. */
    reason: string;

    /** The native-chart point the keep predicate refused. */
    probe: AutoMovieVector2Tuple;
  }

  /** Any other planning failure, such as an invalid constraint. */
  export interface IConstructionRefusal {
    /** No plan was made. */
    success: false;

    /** Discriminant: the constraints or chart admit no plan. */
    type: "construction";

    /** The refused premise, with its relevant input values. */
    reason: string;
  }
}
