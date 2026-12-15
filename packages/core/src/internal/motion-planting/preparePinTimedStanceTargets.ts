import {
  IAutoMovieVector3,
  type IAutoMovieFootPlant,
  type IAutoMoviePinStanceTargets,
} from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { AutoMovieCoreMotionPlanting } from "../../motion/retarget/AutoMovieCoreMotionPlanting";
import { STATIC_SUPPORT_HEIGHT_EPSILON } from "../motion-stance/STATIC_SUPPORT_HEIGHT_EPSILON";
import type { IPinLeg } from "./IPinLeg";
import { sampleSteps } from "./sampleSteps";
import { stepVelocity } from "./stepVelocity";

/**
 * Prepare legs on the scope clock, which track each contacting foot and reuse a
 * pin while its surface remains eligible.
 */
export function preparePinTimedStanceTargets(
  feet: readonly IPinLeg[],
  tolerance: number,
  support: NonNullable<IAutoMoviePinStanceTargets.IProps["support"]>,
): (times: readonly number[]) => AutoMovieCoreMotionPlanting.PinStance {
  const boundaries: readonly number[] = [...support.boundaries].sort(
    (a: number, b: number): number => a - b,
  );
  const firstBoundary: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
      boundaries.length,
      (index: number): number => boundaries[index]!,
    );
  return (times: readonly number[]): AutoMovieCoreMotionPlanting.PinStance => {
    const steps: readonly number[] = sampleSteps(times);
    const bounded: readonly boolean[] = times.map(
      (time: number): boolean => boundaries[firstBoundary(time)] === time,
    );
    return (
      resolved: IAutoMoviePinStanceTargets.IProps["resolved"],
      openingTargets?: IAutoMoviePinStanceTargets.IProps["openingTargets"],
    ): IAutoMoviePinStanceTargets.IResult => {
      const plants: IAutoMovieFootPlant[] = [];
      const targets: (IAutoMovieVector3 | undefined)[][] = times.map(
        (): undefined[] => [],
      );
      for (const { foot, index } of feet) {
        let active: IAutoMovieFootPlant | null = null;
        // The previous sample's foot while it was in swing, or undefined while it
        // was in stance or unsampled: only a run entered from swing touches down.
        let swing: IAutoMovieVector3 | undefined;
        for (const [i, time] of times.entries()) {
          const point: IAutoMovieVector3 | undefined =
            resolved[i]![index]?.worldPosition;
          const height: number | null =
            point === undefined ? null : support.at(time, point, "foot");

          if (
            point === undefined ||
            height === null ||
            point.y > height + tolerance
          ) {
            active = null;
            swing = point;
            continue;
          }
          if (active !== null && bounded[i]!) {
            const retained: number | null = support.at(
              time,
              active.position,
              "foot",
            );
            if (
              retained === null ||
              Math.abs(retained - active.position.y) > STATIC_SUPPORT_HEIGHT_EPSILON
            )
              active = null;
          }
          if (active === null) {
            const carried: IAutoMovieVector3 | undefined =
              i === 0 ? openingTargets?.[index] : undefined;
            const target: IAutoMovieVector3 =
              carried === undefined
                ? { x: point.x, y: height, z: point.z }
                : { ...carried };
            active = {
              foot,
              start: time,
              end: time,
              position: target,
              ...(swing === undefined
                ? {}
                : {
                    touchdown: stepVelocity(
                      swing,
                      point,
                      steps[i]!,
                    ),
                  }),
            };
            plants.push(active);
          }
          swing = undefined;
          active.end = time;
          targets[i]![index] = active.position;
        }
      }
      return { plants, targets };
    };
  };
}
