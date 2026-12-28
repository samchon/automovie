import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanHipHeights } from "./IHumanHipHeights";

/**
 * Levels from which the trunk and both thighs take their places at the hip.
 *
 * @param ankle Height of the ankle joint in millimetres, from which the inseam is counted.
 * @returns `null` where a height is not stated.
 */
export function humanHipHeightsOf(
  ankle: number, body: Partial<Pick<IAutoMovieHumanBodyMeasures, "inseam" | "buttockHeight" | "waistHeight">>,
): IHumanHipHeights | null {
  const { inseam } = body;
  if (inseam === undefined) return null;
  const { buttockHeight } = body;
  if (buttockHeight === undefined) return null;
  const { waistHeight } = body;
  return waistHeight === undefined
    ? null
    : {
        crotch: ankle + inseam,
        seat: buttockHeight,
        highHip: (buttockHeight + waistHeight) / 2,
        waist: waistHeight,
      };
}
