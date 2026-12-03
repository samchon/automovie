import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandStar,
  IAutoMovieHumanHandStarField,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { AutoMovieHumanMonotoneCubic } from "../lofting/AutoMovieHumanMonotoneCubic";
import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieEngineEnvelope } from "@automovie/engine";

/**
 * The hand's skin as radii about inner points along the hand: the star fields
 * of the heel and palm (harmonics of the skin's radius, in the section's own
 * half extents), the web valleys drawn into the palm, and the knuckle line the
 * finger roots follow.
 */
export namespace AutoMovieHumanHandStar {
  /** Compile a star. */
  export function star(
    field: IAutoMovieHumanArmPrior.IStar,
  ): IAutoMovieHumanHandStarField {
    const count: number = field.series[0]!.length;
    return {
      stations: field.stations,
      splines: Array.from(
        { length: count },
        (_: unknown, k: number): IAutoMovieNaturalCubicSpline =>
          AutoMovieEngineNaturalSpline.create(
            field.stations,
            field.series.map((row: readonly number[]): number => row[k]!),
          ),
      ),
    };
  }

  /** A star's `[b, c]` at a station and polar angle, held past its ends. */
  export function starPoint(
    field: IAutoMovieHumanHandStarField,
    a: number,
    theta: number,
  ): IAutoMovieHumanHandStar.StarPointResult {
    const held: number = Math.min(
      field.stations[field.stations.length - 1]!,
      Math.max(field.stations[0]!, a),
    );
    const v: number[] = field.splines.map(
      (s: IAutoMovieNaturalCubicSpline): number =>
        AutoMovieEngineNaturalSpline.evaluate(s, held),
    );
    let r: number = v[4]!;
    for (let k: number = 1; 4 + 2 * k < v.length; k++)
      r +=
        v[3 + 2 * k]! * Math.cos(k * theta) +
        v[4 + 2 * k]! * Math.sin(k * theta);
    return [
      v[0]! + v[2]! * r * Math.cos(theta),
      v[1]! + v[3]! * r * Math.sin(theta),
    ];
  }

  /** Heel skin at a station and angle. */
  export function wholeSkin(
    field: IAutoMovieHumanHandStarField,
    a: number,
    theta: number,
  ): AutoMovieVector3Tuple {
    const [b, c] = starPoint(field, a, theta);
    return [a, b, c];
  }

  /** Palm readers from the thumb's branch to the finger roots. */
  export interface IPalm {
    /** The span from the thumb's branch to the central finger root, mm. */
    span: number;

    /** The skin at a station and phase. */
    skin: (a: number, theta: number) => AutoMovieVector3Tuple;

    /** The skin at a share of the palm's span and phase. */
    point: (u: number, theta: number) => AutoMovieVector3Tuple;
  }

  /** Prepare the palm's knuckle line and its web valleys. */
  export function preparePalm(field: IAutoMovieHumanHandStarField): IPalm {
    const prior: IAutoMovieHumanArmPrior.IHandPrior =
      AutoMovieHumanArmPrior.PRIOR.hand;
    const knots: [number, number][] = [
      [prior.ends[0]![0]!, prior.ends[0]![1]!],
      [prior.ends[1]![0]!, prior.ends[1]![1]!],
      ...prior.webs.map(
        (w: IAutoMovieHumanArmPrior.IWeb): [number, number] => [w.b, w.a],
      ),
    ];
    const branch: number = prior.branch;
    const knuckle: (b: number) => number =
      AutoMovieHumanMonotoneCubic.prepareInterpolate(knots);
    const span: number = knuckle(0) - branch;
    const smoother: (ratio: number) => number =
      AutoMovieEngineEnvelope.prepareSmoother();
    function skin(a: number, theta: number): AutoMovieVector3Tuple {
      let p: [number, number] = starPoint(field, a, theta);
      for (const web of prior.webs) p = webbed(p, a, web, smoother);
      return [a, p[0], p[1]];
    }

    function point(u: number, theta: number): AutoMovieVector3Tuple {
      let a: number = branch + u * span;
      for (let i: number = 0; i < 3; i++)
        a = branch + u * (knuckle(starPoint(field, a, theta)[0]) - branch);
      return skin(a, theta);
    }
    return { span, skin, point };
  }

  /*
   * Skin drawn in toward a web through the hand, in a valley that deepens up to it.
   */
  function webbed(
    p: [number, number],
    a: number,
    web: IAutoMovieHumanArmPrior.IWeb,
    smoother: (ratio: number) => number,
  ): [number, number] {
    const g: number =
      web.depth *
      Math.exp(-0.5 * ((p[0] - web.b) / web.width) ** 2) *
      smoother((a - web.a + web.reach) / web.reach);
    return [p[0], web.c + (p[1] - web.c) * (1 - g)];
  }
}
