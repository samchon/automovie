import type { IAutoMovieHumanHandPalm } from "@automovie/interface";

import { fixedPoint } from "./fixedPoint";
import { fixedCurve } from "./fixedCurve";

export function fixedSection(
  value: IAutoMovieHumanHandPalm.IFixedSectionValue,
): IAutoMovieHumanHandPalm.IFixedSection {
  return {
    ...value,
    originMm: fixedPoint(value.originMm),
    u: fixedPoint(value.u),
    v: fixedPoint(value.v),
    loops: value.loops.map(
      (
        loop: (typeof value.loops)[number],
      ): IAutoMovieHumanHandPalm.IFixedSection["loops"][number] => ({
        ...loop,
        curve: fixedCurve(loop.curve),
      }),
    ),
  };
}
