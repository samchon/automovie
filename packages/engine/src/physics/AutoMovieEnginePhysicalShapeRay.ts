import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/** A bounded ray read through a posed collider's signed distance. */
export namespace AutoMovieEnginePhysicalShapeRay {
  /** The first traced point, its outward normal and the distance sample there. */
  export interface IHit<Sample> {
    /** The traced point, world metres. */
    point: IAutoMovieVector3;

    /** The outward unit normal there, world. */
    normal: IAutoMovieVector3;

    /** The field's sample there. */
    sample: Sample;
  }

  /**
   * Advance by the current signed distance until the ray reaches a surface. The
   * point starts inside when the first distance is negative. Estimate the
   * outward normal by central differences of the same distance field.
   *
   * @param read Signed metres and any caller metadata at a point.
   * @param from The ray's start in metres.
   * @param direction The ray's nonzero direction.
   * @param reach The maximum travel in metres.
   * @returns The first hit within the trace tolerance and step budget.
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

/* Surface tolerance and central-difference half-step, metres. */
const TOLERANCE: number = 1e-5;
const PROBE: number = 1e-4;

/* Grazing rays may exhaust this budget before touching a surface. */
const STEPS: number = 64;

const PROBE_X: IAutoMovieVector3 = { x: PROBE, y: 0, z: 0 };
const PROBE_Y: IAutoMovieVector3 = { x: 0, y: PROBE, z: 0 };
const PROBE_Z: IAutoMovieVector3 = { x: 0, y: 0, z: PROBE };
