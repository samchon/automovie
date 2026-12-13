import type {
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { DELIVERY } from "../prepare-styled-sport-ball-throw/DELIVERY";
import type { IDelivery } from "../prepare-styled-sport-ball-throw/IDelivery";

/**
 * Release landmark, nominal elevation, skill spread and clock for every
 * `throwObject` delivery style (`IAutoMovieMotionHumanThrowObjectForm.Style`).
 *
 * The three planted sport-ball rows (`overarm`, `underarm`, `toss`) reuse
 * `DELIVERY` verbatim; the remaining styles follow the elevation angles and
 * wind-up clocks documented on `IAutoMovieMotionHumanThrowObjectForm.Style`.
 */
export const OBJECT_DELIVERY: Readonly<
  Record<IAutoMovieMotionHumanThrowObjectForm.Style, IDelivery>
> = {
  overarm: DELIVERY.overarm,
  underarm: DELIVERY.underarm,
  toss: DELIVERY.toss,
  rugby: {
    wrist: { x: 0.32, y: -0.18, z: 0.44 },
    elevation: 18,
    spread: spread("rugby"),
    bound: 10,
    deliver: clock("rugby", 0.3),
    recover: 0.55,
    follow: 0.12,
  },
  gridironPass: {
    wrist: { x: 0.38, y: 0.28, z: 0.44 },
    elevation: 17,
    spread: spread("gridironPass"),
    bound: 10,
    deliver: clock("gridironPass", 0.45),
    recover: 0.55,
    follow: 0.12,
  },
  gridironSnap: {
    wrist: { x: 0.22, y: -0.58, z: 0.34 },
    elevation: 22,
    spread: spread("gridironSnap"),
    bound: 12,
    deliver: clock("gridironSnap", 0.24),
    recover: 0.55,
    follow: 0.12,
  },
  windmill: {
    wrist: { x: 0.28, y: -0.62, z: 0.38 },
    elevation: 2,
    spread: spread("windmill"),
    bound: 10,
    deliver: clock("windmill", 0.64),
    recover: 0.55,
    follow: 0.12,
  },
  cricket: {
    wrist: { x: 0.34, y: 0.34, z: 0.42 },
    elevation: -4,
    spread: spread("cricket"),
    bound: 10,
    deliver: clock("cricket", 0.42),
    recover: 0.55,
    follow: 0.12,
  },
  bowling: {
    wrist: { x: 0.26, y: -0.7, z: 0.4 },
    elevation: -1,
    spread: spread("bowling"),
    bound: 8,
    deliver: clock("bowling", 0.58),
    recover: 0.55,
    follow: 0.12,
  },
};

function spread(
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `throwObject.${style}.spread`,
    novice: 6,
    elite: 2.5,
    unit: "degrees",
    source: {
      type: "provisional",
      missing: "release-angle variability of one-handed throws by skill",
    },
  };
}

function clock(
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
  seconds: number,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `throwObject.${style}.deliver`,
    novice: 1.2 * seconds,
    elite: seconds,
    unit: "s",
    axis: "timing",
    scatter: [0.08, 0.03],
    source: {
      type: "provisional",
      missing: "wind-up to release times of one-handed throws by skill",
    },
  };
}
