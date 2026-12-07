import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineNaturalSpline,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLegLaw,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { HUMAN_LEG_SAMPLING_ORDER } from "../leg-sampling/HUMAN_LEG_SAMPLING_ORDER";
import { HUMAN_LEG_LAW_CONTACT } from "./HUMAN_LEG_LAW_CONTACT";
import { HUMAN_LEG_LAW_LAST_INTERIOR } from "./HUMAN_LEG_LAW_LAST_INTERIOR";
import { HUMAN_LEG_LAW_THIGH_FROM } from "./HUMAN_LEG_LAW_THIGH_FROM";
import { humanLegLawLateral } from "./humanLegLawLateral";
import { humanLegLawUnit } from "./humanLegLawUnit";

/** The law's centre and radii at fraction u, canonical frame. */
export function humanLegLawPrepareBare(
  family: IAutoMovieHumanLegLaw.IFamily,
): (u: number) => IAutoMovieHumanLegLaw.IBare {
  const L: number = family.length;
  const smooth: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmooth();
  return (u: number): IAutoMovieHumanLegLaw.IBare => {
    function value(s: IAutoMovieNaturalCubicSpline): number {
      return AutoMovieEngineNaturalSpline.evaluate(s, u);
    }
    const radii: number[] = humanLegLawUnit(family.shape, u);
    const R: number =
      L * Math.exp(value(family.profile) + value(family.correction));
    const inner: number = R * radii[(3 * HUMAN_LEG_SAMPLING_ORDER) / 4]!;
    const lean: number = smooth(
      (u - HUMAN_LEG_LAW_THIGH_FROM) / (HUMAN_LEG_LAW_LAST_INTERIOR - HUMAN_LEG_LAW_THIGH_FROM),
    );
    const axis: number =
      humanLegLawLateral(family.axis, u, L, family.inputs) +
      family.crotchOffset.lateral * lean;

    // The inner edge meets the midline and stays on its own side.
    const edge: number = axis - inner;
    const contact: number =
      Math.max(edge, 0) +
      HUMAN_LEG_LAW_CONTACT * Math.log1p(Math.exp(-Math.abs(edge) / HUMAN_LEG_LAW_CONTACT));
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
