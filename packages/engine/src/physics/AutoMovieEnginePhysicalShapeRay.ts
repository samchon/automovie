import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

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
   */
  export function cast<Sample extends ISample>(
    read: (point: IAutoMovieVector3) => Sample,
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ): IHit<Sample> | undefined {
    const along: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(direction);
    let travelled: number = 0;
    for (let i: number = 0; i < STEPS; ++i) {
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        from,
        along,
        travelled,
      );
      const sample: Sample = read(point);
      if (sample.distance <= TOLERANCE) {
        function slope(axis: IAutoMovieVector3): number {
          return (
            read(AutoMovieEngineVector3.add(point, axis)).distance -
            read(AutoMovieEngineVector3.subtract(point, axis)).distance
          );
        }
        return {
          point,
          normal: AutoMovieEngineVector3.normalize({
            x: slope(PROBE_X),
            y: slope(PROBE_Y),
            z: slope(PROBE_Z),
          }),
          sample,
        };
      }
      travelled += sample.distance;
      if (travelled > reach) return undefined;
    }
    return undefined;
  }

  /** A field reading at a point. */
  export interface ISample {
    /** The signed distance to the surface, metres; negative inside. */
    distance: number;
  }
}

/** Distance counted as touching the surface, metres. */
const TOLERANCE: number = 1e-5;

/** Central-difference half-step of the normal, metres. */
const PROBE: number = 1e-4;

/** Step budget; grazing rays may exhaust it before touching a surface. */
const STEPS: number = 64;

/** Normal probes along each world axis. */
const PROBE_X: IAutoMovieVector3 = { x: PROBE, y: 0, z: 0 };
const PROBE_Y: IAutoMovieVector3 = { x: 0, y: PROBE, z: 0 };
const PROBE_Z: IAutoMovieVector3 = { x: 0, y: 0, z: PROBE };
