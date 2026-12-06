import type { IAutoMovieVector3 } from "@automovie/interface";

import { castPhysicalShapeRay } from "../internal/physical-shape/ray/castPhysicalShapeRay";

/** A bounded ray read through a posed collider's signed distance. */
export namespace AutoMovieEnginePhysicalShapeRay {
  /** The first traced point with its outward normal and sample. */
  export interface IHit<Sample> {
    /** The traced point, world metres. */
    point: IAutoMovieVector3;

    /** The outward unit normal there, world. */
    normal: IAutoMovieVector3;

    /** The field's sample there. */
    sample: Sample;
  }

  /**
   * Sphere-trace a ray to the first surface of a signed distance field.
   *
   * A start inside, at a negative distance, hits at once. The normal is the
   * field's central difference there.
   *
   * @param read Signed metres and any caller metadata at a point.
   * @param from The ray's start in metres.
   * @param direction The ray's nonzero direction.
   * @param reach The maximum travel in metres.
   * @returns The first hit within the tolerance and step budget.
   * @returns The first hit within the trace tolerance and step budget.
   */
  export function cast<Sample extends ISample>(
    read: (point: IAutoMovieVector3) => Sample,
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ): IHit<Sample> | undefined {
    return castPhysicalShapeRay(read, from, direction, reach);
  }

  /** A field reading at a point. */
  export interface ISample {
    /** The signed distance to the surface, metres; negative inside. */
    distance: number;
  }
}

