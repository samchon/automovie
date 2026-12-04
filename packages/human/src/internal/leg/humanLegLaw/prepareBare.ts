import { AutoMovieEngineEnvelope, AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanLegLaw, IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import { AutoMovieHumanLegSampling } from "../../../generation/AutoMovieHumanLegSampling";

import { LAST_INTERIOR } from "./LAST_INTERIOR";
import { CONTACT } from "./CONTACT";
import { THIGH_FROM } from "./THIGH_FROM";
import { lateral } from "./lateral";
import { unit } from "./unit";

export function prepareBare(
  family: IAutoMovieHumanLegLaw.IFamily,
): (u: number) => IAutoMovieHumanLegLaw.IBare {
  const L: number = family.length;
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  return (u: number): IAutoMovieHumanLegLaw.IBare => {
    function value(s: IAutoMovieNaturalCubicSpline): number {
      return AutoMovieEngineNaturalSpline.evaluate(s, u);
    }
    const radii: number[] = unit(family.shape, u);
    const R: number =
      L * Math.exp(value(family.profile) + value(family.correction));
    const inner: number = R * radii[(3 * AutoMovieHumanLegSampling.ORDER) / 4]!;
    const lean: number = smooth(
      (u - THIGH_FROM) / (LAST_INTERIOR - THIGH_FROM),
    );
    const axis: number =
      lateral(family.axis, u, L, family.inputs) +
      family.crotchOffset.lateral * lean;

    // The inner edge meets the midline and stays on its own side.
    const edge: number = axis - inner;
    const contact: number =
      Math.max(edge, 0) +
      CONTACT * Math.log1p(Math.exp(-Math.abs(edge) / CONTACT));
    return {
      centre: [
        family.ankle.forward +
          L * value(family.forward) +
          family.crotchOffset.forward * lean,
        contact + inner,
      ],
      radii: radii.map((v: number): number => R * v),
    };
  };
}
