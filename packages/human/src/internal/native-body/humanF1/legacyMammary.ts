import { AutoMovieEngineLoftPoint, AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionPortLoop, IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieLoftSectionFrame, IAutoMovieViewLoft } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";

import { assemble } from "./assemble";
import { LAYER_MM } from "./LAYER_MM";
import { RAIL_MM } from "./RAIL_MM";
import { SHOULDER_COLUMNS } from "./SHOULDER_COLUMNS";
import type { IChart } from "./IChart";
import { trunkChart } from "./trunkChart";
import { BREAST_CHEST_MM } from "./BREAST_CHEST_MM";
import { around } from "./around";

/**
 * Original non-native pose producer; no supplied native field falls back
 * through this path.
 */
export function legacyMammary(
  side: 1 | -1,
  placed: IAutoMovieHumanF1.IAssembly = assemble(),
): IAutoMovieConstructionPortLoop {
  const family: IAutoMovieHumanConicLoft.IFamily = placed.body.breast;
  const first: number = family.knots[0]!;
  const rail: number = first + RAIL_MM.breast;
  const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    { ...family, tips: undefined, reliefs: undefined },
    [first, rail, first + 2 * LAYER_MM, first + 4 * LAYER_MM],
  );
  if (loft.chain === null)
    throw new Error("the breast's first stations do not loft");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;

  // The path's point and directions at the rail: along it, up squared to it, and to +Z square to both.
  const frame: IAutoMovieLoftSectionFrame =
    AutoMovieHumanConicLoft.axis(family).at(rail);
  const w: number[] = [0, 1, 2].map(
    (k: number): number => family.centres[1]![k]! - family.centres[0]![k]!,
  );
  const length: number = Math.hypot(w[0]!, w[1]!, w[2]!);
  const t: number[] = w.map((x: number): number => x / length);
  const y: AutoMovieVector3Tuple = AutoMovieHumanF1Placement.frame(
    "thorax",
    placed.frames,
  ).axes[1];
  const rise: number = t[0]! * y[0] + t[1]! * y[1] + t[2]! * y[2];
  const up: number[] = [
    y[0] - rise * t[0]!,
    y[1] - rise * t[1]!,
    y[2] - rise * t[2]!,
  ];
  const lateral: number[] = [
    t[1]! * up[2]! - t[2]! * up[1]!,
    t[2]! * up[0]! - t[0]! * up[2]!,
    t[0]! * up[1]! - t[1]! * up[0]!,
  ];
  const chest: (clock: number) => number =
    AutoMovieEngineNaturalSpline.periodic(BREAST_CHEST_MM);
  const railAt: (t: number) => number[] = AutoMovieEngineLoftPoint.sampler(
    chain,
    rail,
  );
  const ring: number[][] = Array.from(
    { length: 4 * SHOULDER_COLUMNS },
    (_: unknown, j: number): number[] => {
      const p: number[] = railAt((2 * Math.PI * j) / (4 * SHOULDER_COLUMNS));
      const off: number[] = [0, 1, 2].map(
        (k: number): number => p[k]! - frame.origin[k]!,
      );
      const r: number = Math.hypot(off[0]!, off[1]!, off[2]!);
      const clock: number = Math.atan2(
        off[0]! * lateral[0]! + off[1]! * lateral[1]! + off[2]! * lateral[2]!,
        off[0]! * up[0]! + off[1]! * up[1]! + off[2]! * up[2]!,
      );
      const out: number = chest(clock < 0 ? clock + 2 * Math.PI : clock) / r;
      return [0, 1, 2].map(
        (k: number): number => frame.origin[k]! + off[k]! * out,
      );
    },
  );
  const chart: (p: readonly number[]) => IChart = trunkChart(placed);
  const seen: IChart[] = ring.map(chart);
  const radius: number =
    seen.reduce(
      (sum: number, p: IChart): number => sum + Math.hypot(p.u, p.v),
      0,
    ) / seen.length;
  return around(
    seen.map((p: IChart): [number, number] => [
      p.station,
      side * Math.atan2(p.v, p.u),
    ]),
    SHOULDER_COLUMNS,
    0,
    radius,
    side,
  );
}
