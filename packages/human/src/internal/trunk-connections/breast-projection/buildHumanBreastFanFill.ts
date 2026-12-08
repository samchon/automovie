import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionFill,
} from "@automovie/interface";

import type { IHumanBreastFanFillParams } from "./IHumanBreastFanFillParams";

/**
 * Construct bilateral thin-plate fairing fill declarations for the mammary
 * band fan, using band-chart addresses when native ports are active or
 * mirrored world datum coordinates otherwise (`Derived` bilateral mapping).
 *
 * @param params Injectable band-address and radius parameters.
 * @param useBandAnchor True when native port band-address anchoring is enabled.
 * @param worldPointMm Positive-side world fallback datum in mm (used when `useBandAnchor` is false).
 * @returns `[leftFill, rightFill]` engine fill declarations in metres.
 */
export function buildHumanBreastFanFill(
  params: IHumanBreastFanFillParams,
  useBandAnchor: boolean,
  worldPointMm?: Readonly<AutoMovieVector3Tuple>,
): [IAutoMovieConstructionFill, IAutoMovieConstructionFill] {
  if (params.radiusMm <= 0)
    throw new Error("breast fan fill radiusMm must be positive");
  if (params.stationShare < 0 || params.stationShare > 1)
    throw new Error("breast fan fill stationShare must lie in [0, 1]");
  const radius: number = params.radiusMm / 1000;
  if (useBandAnchor) {
    return [
      {
        anchor: {
          face: "band.breast",
          stationShare: params.stationShare,
          phase: params.phase,
        },
        radius,
      },
      {
        anchor: {
          face: "band.breast.mirror",
          stationShare: params.stationShare,
          phase: params.phase,
        },
        radius,
      },
    ];
  }
  if (worldPointMm === undefined)
    throw new Error(
      "breast fan fill requires worldPointMm when band anchor is disabled",
    );
  return [
    {
      point: [
        worldPointMm[0] / 1000,
        worldPointMm[1] / 1000,
        worldPointMm[2] / 1000,
      ],
      radius,
    },
    {
      point: [
        worldPointMm[0] / 1000,
        worldPointMm[1] / 1000,
        -worldPointMm[2] / 1000,
      ],
      radius,
    },
  ];
}
