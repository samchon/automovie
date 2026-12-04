import { AutoMovieEngineLoftPoint, AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieViewLoft } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";

import { assemble } from "./assemble";
import { LAYER_MM } from "./LAYER_MM";
import { NOSE_RAILS_MM } from "./NOSE_RAILS_MM";
import { NOSE_COLUMNS } from "./NOSE_COLUMNS";
import type { IChart } from "./IChart";
import { trunkChart } from "./trunkChart";
import { NOSE_MARGIN_MM } from "./NOSE_MARGIN_MM";
import { NOSE_SUBNASAL_MM } from "./NOSE_SUBNASAL_MM";
import { around } from "./around";

/**
 * Original non-native pose producer; no supplied native field falls back
 * through this path.
 */
export function legacyNostril(
  placed: IAutoMovieHumanF1.IAssembly = assemble(),
): IAutoMovieConstructionPortLoop {
  const family: IAutoMovieHumanConicLoft.IFamily = placed.body.nose;
  const first: number = family.knots[0]!;
  const along: (psi: number) => number =
    AutoMovieEngineNaturalSpline.periodic(
      NOSE_RAILS_MM.map((rail: number): number => first + rail),
    );
  const far: number = first + Math.max(...NOSE_RAILS_MM);
  const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    { ...family, tips: undefined, reliefs: undefined },
    [first, (first + far) / 2, far, far + LAYER_MM],
  );
  if (loft.chain === null)
    throw new Error("the nose's first stations do not loft");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
  const chart: (p: readonly number[]) => IChart = trunkChart(placed);
  const ring: IChart[] = Array.from(
    { length: 4 * NOSE_COLUMNS },
    (_: unknown, j: number): IChart => {
      const psi: number = (2 * Math.PI * j) / (4 * NOSE_COLUMNS);
      return chart(AutoMovieEngineLoftPoint.point(chain, along(psi), psi));
    },
  );
  const radius: number =
    ring.reduce(
      (sum: number, p: IChart): number => sum + Math.hypot(p.u, p.v),
      0,
    ) / ring.length;
  return around(
    ring.map((p: IChart): [number, number] => [
      p.station,
      Math.atan2(p.v, p.u),
    ]),
    NOSE_COLUMNS,
    (clock: number): number =>
      NOSE_MARGIN_MM + NOSE_SUBNASAL_MM * Math.max(0, -Math.cos(clock)) ** 6,
    radius,
    1,
  );
}
