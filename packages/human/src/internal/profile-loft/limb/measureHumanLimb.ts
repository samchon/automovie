import { AutoMovieGeometryNaturalSpline as Spline } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";

/** Sizes of one person's trunk or limb: every share of the form times the person's own girths. */
export function measureHumanLimb(
  { stations, swellings }: IHumanLimbForm, body: Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>,
): IHumanLimbMeasures {
  const girths: number[] = stations.map(({ girth }) =>
    Object.entries(girth).reduce((sum, [tape, share]) => sum + share * body[tape as HumanLimbTape], 0));
  const girthAt: IAutoMovieNaturalCubicSpline = Spline.create(stations.map(({ place }) => place), girths);
  return {
    girths,
    swellings: Object.fromEntries(Object.entries(swellings).map(([name, { place, height, over }]) => [
      name, height * (over ? body[over[0]] - body[over[1]] : Spline.evaluate(girthAt, place)) / (2 * Math.PI),
    ])),
  };
}
