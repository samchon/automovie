import type {
  IAutoMovieAffineCoefficients,
  IAutoMovieHumanBodyAnthropometry,
} from "@automovie/interface";

/**
 * Each tape and length on stature, mm, the default of an unknown control:
 * ordinary least squares by sex on ANSUR 1988 (chest, below-bust chest,
 * natural waist, buttock, neck base, bustpoint breadth, natural waist back
 * length, neck to bust point, elbow, wrist and hand circumferences, the
 * proximal thigh just below the gluteal furrow, knee and calf
 * circumferences; the inseam as crotch height less lateral malleolus
 * height), ANSUR II (neck below the larynx, acromion-radiale,
 * radiale-stylion) and Heinz et al. 2003 (forearm). Girths follow stature weakly (R2 0.04 to 0.26), lengths strongly
 * (0.44 to 0.73). The relaxed mid-upper arm circumference, which no survey
 * with stature in hand takes relaxed, is NHANES 2015-2018's mean at 20 to 29
 * years over its mean stature (315 over 1626, 341 over 1758).
 */
export const HUMAN_BODY_ANATOMY_TAPE_ON_STATURE: Readonly<
  Record<
    IAutoMovieHumanBodyAnthropometry.TapeControl,
    readonly [IAutoMovieAffineCoefficients, IAutoMovieAffineCoefficients]
  >
> = {
  chest: [
    { a: 545.3, b: 0.222 },
    { a: 424.64, b: 0.3228 },
  ],
  underbust: [
    { a: 421.77, b: 0.2135 },
    { a: 422.58, b: 0.2868 },
  ],
  waist: [
    { a: 421.48, b: 0.1866 },
    { a: 344.49, b: 0.2822 },
  ],
  hip: [
    { a: 410.58, b: 0.3414 },
    { a: 327.64, b: 0.3736 },
  ],
  neckBase: [
    { a: 183.41, b: 0.0999 },
    { a: 218.24, b: 0.1083 },
  ],
  neck: [
    { a: 186.11, b: 0.0882 },
    { a: 268.79, b: 0.0734 },
  ],
  bustSpan: [
    { a: 99.54, b: 0.0523 },
    { a: 75.45, b: 0.08 },
  ],
  neckToWaist: [
    { a: 61.09, b: 0.1879 },
    { a: 49.6, b: 0.2064 },
  ],
  shoulderToApex: [
    { a: 106.79, b: 0.0989 },
    { a: 80.82, b: 0.1091 },
  ],
  upperArmLength: [
    { a: -34.0, b: 0.212 },
    { a: -20.9, b: 0.2028 },
  ],
  lowerArmLength: [
    { a: -24.5, b: 0.1632 },
    { a: -14.4, b: 0.1608 },
  ],
  bicep: [
    { a: 0, b: 0.1937 },
    { a: 0, b: 0.194 },
  ],
  elbow: [
    { a: 100.63, b: 0.0845 },
    { a: 96.35, b: 0.1029 },
  ],
  forearm: [
    { a: 135.78, b: 0.0618 },
    { a: 165.47, b: 0.0658 },
  ],
  wrist: [
    { a: 61.16, b: 0.0553 },
    { a: 62.05, b: 0.0639 },
  ],
  handCircumference: [
    { a: 85.73, b: 0.0616 },
    { a: 93.86, b: 0.0683 },
  ],
  inseam: [
    { a: -185.34, b: 0.55 },
    { a: -199.46, b: 0.5522 },
  ],
  thigh: [
    { a: 279.52, b: 0.1846 },
    { a: 225.0, b: 0.2116 },
  ],
  knee: [
    { a: 127.95, b: 0.1456 },
    { a: 119.27, b: 0.1521 },
  ],
  calf: [
    { a: 181.53, b: 0.1049 },
    { a: 158.19, b: 0.1252 },
  ],
};
