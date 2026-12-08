import type { IAutoMovieHumanHandPalm } from "@automovie/interface";

import { humanHandPalmFixedCurve } from "./humanHandPalmFixedCurve";
import { humanHandPalmFixedPoint } from "./humanHandPalmFixedPoint";

/**
 * Restore the unchanged absolute frame and cubic loops of an authored
 * section.
 */
export function humanHandPalmFixedSection(
  value: IAutoMovieHumanHandPalm.IFixedSectionValue,
): IAutoMovieHumanHandPalm.IFixedSection {
  return {
    ...value,
    originMm: humanHandPalmFixedPoint(value.originMm),
    u: humanHandPalmFixedPoint(value.u),
    v: humanHandPalmFixedPoint(value.v),
    loops: value.loops.map(
      (
        loop: (typeof value.loops)[number],
      ): IAutoMovieHumanHandPalm.IFixedSection["loops"][number] => ({
        ...loop,
        curve: humanHandPalmFixedCurve(loop.curve),
      }),
    ),
  };
}
