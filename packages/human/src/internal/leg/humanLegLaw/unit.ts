import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

export function unit(
  shape: IAutoMovieNaturalCubicSpline[],
  u: number,
): number[] {
  const f: number[] = shape.map((s: IAutoMovieNaturalCubicSpline): number =>
    AutoMovieEngineNaturalSpline.evaluate(s, u),
  );
  const raw: number[] = AutoMovieHumanLegSampling.PHASES.map(
    (t: number): number => {
      let v: number = f[0]!;
      for (let k: number = 1; 2 * k < f.length; k++)
        v += f[2 * k - 1]! * Math.cos(k * t) + f[2 * k]! * Math.sin(k * t);
      return v;
    },
  );
  const area: number =
    raw.reduce((s: number, v: number): number => s + v * v, 0) *
    (Math.PI / raw.length);
  const k: number = Math.sqrt(Math.PI / area);
  return raw.map((v: number): number => v * k);
}
