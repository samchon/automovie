import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionPolygon,
} from "@automovie/interface";

import type { ICompiledLoop } from "./ICompiledLoop";
import { interpolateSpline } from "./interpolateSpline";
import { parameterizeSweepSection } from "./parameterizeSweepSection";
import { SWEEP_PARAMETER_SAMPLES } from "./SWEEP_PARAMETER_SAMPLES";

/**
 * Compile one loop of a sweep by parameter.
 *
 * Each station's curve is sampled at the same parameters; each sample is
 * splined along the spine, linear between samples.
 */
export function compileLoop(
  sections: IAutoMovieSweepSection[],
  knots: number[],
  loop: number,
): ICompiledLoop {
  const polygon: boolean = sections[0]!.type === "polygon";
  const count: number = polygon
    ? (sections[0] as IAutoMovieSweepSectionPolygon).points.length
    : SWEEP_PARAMETER_SAMPLES;
  const samples: IAutoMovieSweepSection.IPoint[][] = sections.map(
    (
      section: IAutoMovieSweepSection,
      k: number,
    ): IAutoMovieSweepSection.IPoint[] => {
      if (section.type === "radial")
        throw new Error("radial sections need direction correspondence");
      if (
        (section.type === "polygon") !== polygon ||
        (polygon &&
          (section as IAutoMovieSweepSectionPolygon).points.length !== count)
      )
        throw new Error(
          `sweep station ${k} loop ${loop} must be a polygon of ${count} corners like station 0, or a curve like it`,
        );
      const curve: IAutoMovieParameterizeSweepSection.IResult =
        parameterizeSweepSection(section);
      return Array.from(
        { length: count },
        (_: unknown, j: number): IAutoMovieSweepSection.IPoint =>
          curve.point(j / count),
      );
    },
  );
  function axis(key: "x" | "y"): Array<(u: number) => number> {
    return Array.from(
      { length: count },
      (_: unknown, j: number): ((u: number) => number) =>
        interpolateSpline({
          knots,
          values: samples.map(
            (s: IAutoMovieSweepSection.IPoint[]): number => s[j]![key],
          ),
        }),
    );
  }
  const xs: Array<(u: number) => number> = axis("x");
  const ys: Array<(u: number) => number> = axis("y");
  return {
    point: (u: number, v: number): IAutoMovieSweepSection.IPoint => {
      const x: number = (v - Math.floor(v)) * count;
      const j: number = Math.min(count - 1, Math.floor(x));
      const t: number = x - j;
      const a: IAutoMovieSweepSection.IPoint = { x: xs[j]!(u), y: ys[j]!(u) };
      if (t === 0) return a;
      const l: number = (j + 1) % count;
      return { x: a.x + (xs[l]!(u) - a.x) * t, y: a.y + (ys[l]!(u) - a.y) * t };
    },
  };
}
