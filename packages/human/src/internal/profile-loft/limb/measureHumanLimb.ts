import { AutoMovieGeometryNaturalSpline as Spline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbMeasures } from "./IHumanLimbMeasures";

/** Sizes of one person's trunk or limb: every share of the form times the person's own girths. */
export function measureHumanLimb(
  { stations, swellings }: IHumanLimbForm, body: IHumanGirths,
): IHumanLimbMeasures {
  const read = (tape: keyof IHumanGirths): number => {
    const value: number | undefined = body[tape];
    if (value === undefined) throw new RangeError(`Missing girth: ${tape}`);
    return value;
  };
  const girths: number[] = stations.map(({ girth }) =>
    Object.entries(girth).reduce(
      (sum, [tape, share]) => sum + share * read(tape as keyof IHumanGirths),
      0,
    ),
  );
  const girthAt: IAutoMovieNaturalCubicSpline = Spline.create(
    stations.map(({ place }) => place),
    girths,
  );
  return {
    girths,
    swellings: Object.fromEntries(
      Object.entries(swellings).map(([name, { place, height, over }]) => [
        name,
        height * (over ? body[over[0]] - body[over[1]] : Spline.evaluate(girthAt, place)) / (2 * Math.PI),
      ]),
    ),
  };
}
