import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanFlight } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export namespace prepareHumanFlightBounce {
  /** One interval of the prepared vertical displacement, relative to the bed. */
  export interface IHumanFlightBounceSpan {
    start: number;
    end: number;
    contact: boolean;
    divisions: number;
    at: (seconds: number) => number;
    rate: (seconds: number) => number;
  }

  /**
   * Measure the spring and projectile stages from AutoMovie
   * 3ec4f299e48a755b639db52c3d71d0e1fcc77ba1,
   * packages/motions/src/exercise/internal/trampolineBounce.ts.
   */
  export function prepare(
    mass: number,
    props: IAutoMovieMotionHumanFlight.IBed,
    record?: (span: IHumanFlightBounceSpan) => void,
  ): IAutoMovieMotionHumanFlight.IBounced {
    const { keep, push, apex, count, stiffness } = props;
    const { above, within, integer } = AutoMovieMotionHumanRefusal.Bound;
    within("keep", keep, 0, 1, "", "minimum");
    above("push", push, 0, "m");
    above("apex", apex, 0, "m");
    above("stiffness.linear", stiffness.linear, 0, "N/m");
    within("stiffness.cubic", stiffness.cubic, 0, Infinity, "N/m³");
    integer("count", count);
    const ceiling: number = push / (1 - keep);
    within("apex", apex, 0, ceiling, "m");

    const g: number = AutoMovieEngineGravity.STANDARD;
    const weight: number = mass * g;
    const linearDepth: number = weight / stiffness.linear;
    const takeoffs: number[] = [];
    const apexes: number[] = [];
    const touchdowns: number[] = [];
    const heights: number[] = [];
    let h: number = Math.min(apex, push);
    let speed: number = Math.sqrt(2 * g * h);
    let cursor: number = 0;
    // The source's standing push lowers 0.12 m for 0.3 s before rising.
    cosine(0.12, 0.3, Math.PI, 0.06, -0.06, Math.PI);
    cosine(0.12, (Math.PI / 2) * (0.12 / speed), Math.PI / 2, 0.12);
    for (let k: number = 0; k < count; ++k) {
      const rise: number = speed / g;
      heights.push(h);
      takeoffs.push(cursor);
      apexes.push(cursor + rise);
      if (record !== undefined) {
        const launch: number = speed;
        record({
          start: cursor,
          end: cursor + 2 * rise,
          contact: false,
          divisions: 1,
          at: (t: number): number => t * (launch - (g / 2) * t),
          rate: (t: number): number => launch - g * t,
        });
      }
      cursor += 2 * rise;
      touchdowns.push(cursor);
      const depth: number = deflection(h);
      cosine(
        depth,
        (Math.PI / 2) * (depth / speed),
        Math.PI / 2,
        depth,
        0,
        -Math.PI / 2,
      );
      if (k + 1 < count) {
        h = Math.min(apex, keep * h + push);
        speed = Math.sqrt(2 * g * h);
        cosine(depth, (Math.PI / 2) * (depth / speed), Math.PI / 2, depth);
      } else {
        // The source's final controlled rise and settled hold.
        cosine(depth, 0.6, Math.PI, depth / 2, -depth / 2);
        cosine(0, 0.2, 0, 0);
      }
    }
    return { duration: cursor, takeoffs, apexes, touchdowns, heights };

    function cosine(
      depth: number,
      duration: number,
      angle: number,
      amplitude: number,
      offset: number = 0,
      phase: number = 0,
    ): void {
      if (record !== undefined) {
        const frequency: number = angle / duration;
        // Cubic Hermite remainder: |f''''| h^4 / 384 bounds each span.
        const divisions: number = Math.max(1, Math.ceil(angle * (
          depth / (384 * AutoMovieEngineFilmTolerance.REFINEMENT)
        ) ** 0.25));
        record({
          start: cursor,
          end: cursor + duration,
          contact: true,
          divisions,
          at: (t: number): number => offset - amplitude * Math.cos(phase + frequency * t),
          rate: (t: number): number => amplitude * frequency * Math.sin(phase + frequency * t),
        });
      }
      cursor += duration;
    }

    function deflection(height: number): number {
      // A strictly convex energy residual with exactly one positive zero.
      // The linear-only zero brackets the cubic spring's zero from above.
      const upper: number =
        linearDepth + Math.sqrt(linearDepth * (linearDepth + 2 * height));
      if (stiffness.cubic === 0) return upper;
      return AutoMovieEngineMath.bracketedRoot(
        (x: number): number =>
          (stiffness.linear * x ** 2) / 2 +
          (stiffness.cubic * x ** 4) / 4 -
          weight * (height + x),
        0,
        upper,
        Math.min(AutoMovieEngineFilmTolerance.REFINEMENT, upper) * 1e-3,
      );
    }
  }
}
