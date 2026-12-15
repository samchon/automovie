import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreEnvelope } from "../../motion/evaluation/AutoMovieCoreEnvelope";
import type { AutoMovieCoreMotionSail } from "../../motion/evaluation/AutoMovieCoreMotionSail";
import { KELVIN_SLOPE } from "./KELVIN_SLOPE";

/**
 * Prepares the elevation of a straight-running hull's wake.
 */
export function sailPrepareWake(
  props: AutoMovieCoreMotionSail.IWake,
): (point: IAutoMovieVector3) => number {
  const { speed, length, height }: AutoMovieCoreMotionSail.IWake = props;
  if (speed <= 0.4 || length <= 0 || height <= 0) return (): number => 0;
  const smooth: (ratio: number) => number =
    AutoMovieCoreEnvelope.prepareSmooth();
  const amplitude: number = (height / 1.45) * smooth((speed - 0.4) / 1.8);
  const halfLength: number = length / 2;
  const beam: number = length / 3.8;
  const halfBeam: number = beam / 2;
  const inverseBeam: number = 1 / beam;
  const inverseTail: number =
    1 / (1.35 * beam * (6 + Math.min(1.4, speed / 7) * 9));
  const beamQuarter: number = beam * 0.25;
  const armBase: number = beam * 0.14;
  const wedgeWidth: number = beam * 1.6 + 2;
  const centreInner: number = beam * 0.8;
  const centreOuter: number = beam * 2.2;
  const centreFloor: number = beam * 1.2;
  const bow: number = halfLength + beam * 0.2;
  const shoulder: number = beam * 0.7;
  const bowWidth: number = 1 / (beam * 0.85);
  const shoulderWidth: number = 1 / (beam * 1.5);
  const waveNumber: number = 9.81 / Math.max(4, speed ** 2);
  const divergentAlong: number = waveNumber / Math.cos(0.96);
  const divergentAcross: number = divergentAlong * Math.tan(0.96);
  return (point: IAutoMovieVector3): number => {
    const lateral: number = Math.abs(point.x);
    const run: number = halfLength - point.z;
    const crestRadius: number = Math.hypot(lateral, point.z - bow) * bowWidth;
    const troughRadius: number =
      Math.hypot(lateral, point.z - shoulder) * shoulderWidth;
    const bowWave: number =
      1.45 * Math.exp(-Math.min(20, crestRadius ** 2)) -
      0.55 * Math.exp(-Math.min(20, troughRadius ** 2));
    const behind: number = smooth((run * inverseBeam + 0.3) / 0.8);
    const tail: number = AutoMovieCoreMath.clampUnitInterval(
      1 + point.z * inverseTail,
    );
    const wedgeLine: number = run * KELVIN_SLOPE;
    const wedge: number =
      1 - smooth((lateral - wedgeLine - halfBeam) / wedgeWidth);
    if (behind === 0 || tail === 0 || wedge === 0) return amplitude * bowWave;
    const radius: number = Math.max(1, run * inverseBeam);
    const centre: number =
      1 -
      smooth(
        (lateral - centreInner) /
          (Math.max(wedgeLine + centreOuter, centreFloor) - centreInner),
      );
    const transverse: number =
      (0.5 *
        centre *
        Math.cos(
          waveNumber *
            (run - (1.35 * lateral ** 2) / Math.max(run, halfBeam)),
        )) /
      Math.sqrt(radius);
    const armOffset: number =
      (lateral - wedgeLine - beamQuarter) /
      Math.max(0.4, armBase + run * 0.022);
    const envelope: number =
      0.15 + 0.85 * Math.exp(-Math.min(24, (armOffset * 0.5) ** 2));
    const divergent: number =
      (1.05 *
        envelope *
        Math.cos(divergentAlong * run + divergentAcross * lateral)) /
      Math.cbrt(radius);
    return (
      amplitude * (bowWave + (transverse + divergent) * wedge * tail * behind)
    );
  };
}
