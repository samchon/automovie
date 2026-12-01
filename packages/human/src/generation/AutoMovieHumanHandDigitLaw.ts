import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandDigitLaw,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { AutoMovieHumanHandVector } from "./AutoMovieHumanHandVector";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieEngineSolidVector } from "@automovie/engine";

/**
 * A digit's law in the hand form's axes: the centre line through its anchors,
 * the width and depth of its sections along it, and the rounded tip's apex,
 * where the radius equals the length left to the apex.
 */
export namespace AutoMovieHumanHandDigitLaw {
  /** A digit's line at a length from its root. */
  export function linePoint(
    d: IAutoMovieHumanHandDigit,
    s: number,
  ): AutoMovieVector3Tuple {
    return [
      AutoMovieEngineNaturalSpline.evaluate(d.line[0]!, s),
      AutoMovieEngineNaturalSpline.evaluate(d.line[1]!, s),
      AutoMovieEngineNaturalSpline.evaluate(d.line[2]!, s),
    ];
  }

  /** A digit's unit tangent toward its tip. */
  export function lineTangent(
    d: IAutoMovieHumanHandDigit,
    s: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineVector3.normalizeTuple(
      AutoMovieEngineSolidVector.sub(
        linePoint(d, s + 0.05),
        linePoint(d, s - 0.05),
      ),
    );
  }

  /** Axes across a digit's line: toward the thumb's side and through the hand. */
  export function digitAxes(
    t: AutoMovieVector3Tuple,
  ): IAutoMovieHumanHandDigitLaw.DigitAxesResult {
    const k: number = t[1];
    const b: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple([
      -k * t[0],
      1 - k * t[1],
      -k * t[2],
    ]);
    return [b, AutoMovieEngineSolidVector.cross(t, b)];
  }

  /**
   * A digit's law from its anchors and its root.
   *
   * @param root Its first ring at the web, for its centre and the sense its phase
   *   turns.
   */
  export function digit(
    source: IAutoMovieHumanArmPrior.IDigit,
    root: AutoMovieVector3Tuple[],
    start: IAutoMovieHumanHandDigitLaw.IDigitStart = null,
  ): IAutoMovieHumanHandDigit {
    const n: number = source.order;
    const centre: AutoMovieVector3Tuple =
      start?.centre ??
      ([0, 1, 2].map(
        (c: number): number =>
          root.reduce(
            (s: number, p: AutoMovieVector3Tuple): number => s + p[c]!,
            0,
          ) / root.length,
      ) as AutoMovieVector3Tuple);
    const sizes: number[] = source.anchors
      .map((r: readonly number[]): number => Math.sqrt(r[3]! * r[4]!))
      .sort((a: number, b: number): number => a - b);
    const middle: number = sizes[sizes.length >> 1]!;
    const kept: (readonly number[])[] = source.anchors
      .filter(
        (r: readonly number[]): boolean =>
          Math.sqrt(r[3]! * r[4]!) >= 0.5 * middle &&
          r[0]! >= centre[0] + source.blend,
      )
      .reverse();
    const points: AutoMovieVector3Tuple[] = [
      centre,
      ...kept.map(
        (r: readonly number[]): AutoMovieVector3Tuple => [r[0]!, r[1]!, r[2]!],
      ),
    ];
    const lengths: number[] = [0];
    for (let i: number = 1; i < points.length; i++)
      lengths.push(
        lengths[i - 1]! +
          AutoMovieEngineSolidVector.norm(
            AutoMovieEngineSolidVector.sub(points[i]!, points[i - 1]!),
          ),
      );
    const line: IAutoMovieNaturalCubicSpline[] = [0, 1, 2].map(
      (c: number): IAutoMovieNaturalCubicSpline =>
        AutoMovieEngineNaturalSpline.create(
          lengths,
          points.map((p: AutoMovieVector3Tuple): number => p[c]!),
        ),
    );
    const tube: IAutoMovieHumanHandDigit = {
      centre,
      line,
      width: [],
      depth: [],
      angles: [],
      first: 0,
      clear: [],
      cap: 0,
      pole: [0, 0, 0],
    };

    // The tip closes where the radius reaches the distance to the apex.
    function size(s: number, c: number): number {
      let i: number = 0;
      while (i + 2 < lengths.length && lengths[i + 1]! < s) i++;
      const low: number = i === 0 ? kept[0]![c]! : kept[i - 1]![c]!;
      const high: number = kept[i]![c]!;
      const f: number = (s - lengths[i]!) / (lengths[i + 1]! - lengths[i]!);
      return low + Math.min(1, Math.max(0, f)) * (high - low);
    }
    const last: number = lengths[lengths.length - 1]!;
    const apex: AutoMovieVector3Tuple = [
      source.pole[0],
      source.pole[1],
      source.pole[2],
    ];
    let cap: number = last;
    for (let s: number = lengths[1]!; s < last; s += 0.25)
      if (
        Math.sqrt(size(s, 3) * size(s, 4)) >=
        AutoMovieEngineSolidVector.norm(
          AutoMovieEngineSolidVector.sub(apex, linePoint(tube, s)),
        )
      ) {
        cap = s;
        break;
      }
    function knots(c: number): [number, number][] {
      return [
        [
          0,
          start === null ? kept[0]![c]! : c === 3 ? start.width : start.depth,
        ],
        ...lengths
          .slice(1)
          .filter((s: number): boolean => s < cap - 1)
          .map((s: number, i: number): [number, number] => [s, kept[i]![c]!]),
        [cap, size(cap, c)],
      ];
    }
    tube.width = knots(3).map(([length, halfWidth]: [number, number]) => ({
      length,
      halfWidth,
    }));
    tube.depth = knots(4).map(([length, halfDepth]: [number, number]) => ({
      length,
      halfDepth,
    }));
    tube.cap = cap;
    const tip: AutoMovieVector3Tuple = lineTangent(tube, cap - 0.05);
    const reach: number = AutoMovieEngineSolidVector.norm(
      AutoMovieEngineSolidVector.sub(apex, linePoint(tube, cap)),
    );
    const end: AutoMovieVector3Tuple = linePoint(tube, cap);
    tube.pole = [
      end[0] + reach * tip[0],
      end[1] + reach * tip[1],
      end[2] + reach * tip[2],
    ];

    // The section turns the way its parent's ring runs round it, so a ring's
    // phase keeps the sense of the rings it joins.
    const [b, c] = digitAxes(lineTangent(tube, 0.1));
    const plain: [number, number][] = root.map(
      (p: AutoMovieVector3Tuple): [number, number] => {
        const v: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
          p,
          centre,
        );
        return [
          AutoMovieEngineSolidVector.dot(v, b),
          AutoMovieEngineSolidVector.dot(v, c),
        ];
      },
    );
    const area: number = plain.reduce(
      (s: number, p: [number, number], m: number): number => {
        const q: [number, number] = plain[(m + 1) % plain.length]!;
        return s + p[0] * q[1] - q[0] * p[1];
      },
      0,
    );
    const turn: number =
      area >= 0
        ? AutoMovieHumanHandVector.TWO_PI
        : -AutoMovieHumanHandVector.TWO_PI;
    tube.angles = Array.from(
      { length: n },
      (_: unknown, m: number): number => (turn * m) / n,
    );

    return tube;
  }
}
