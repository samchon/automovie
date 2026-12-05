import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBikeGuidePrint } from "./IHumanBikeGuidePrint";
import { prepareHumanBikeGuideStance } from "./prepareHumanBikeGuideStance";

/**
 * Where a foot is at a second. On its print the ball stays put while, over the
 * second half of the stance, the heel rises about it to `ROCKER` degrees by
 * lift-off (Perry's forefoot rocker); between prints the foot swings from that
 * lifted pose to the next print with a clearance pulse.
 */
export function prepareHumanBikeGuidePlace(
  prints: readonly IHumanBikeGuidePrint[],
  ball: IAutoMovieVector3,
): (t: number) => IHumanBikeGuidePrint {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // Each print with its stance, and, where a print follows it, the swing it
  // leaves by from its pose at its own lift-off to that print.
  const stands: readonly IStand[] = prints.map(
    (print: IHumanBikeGuidePrint, i: number): IStand => {
      const stance: (t: number) => IHumanBikeGuidePrint =
        prepareHumanBikeGuideStance(print, ball);
      const next: IHumanBikeGuidePrint | undefined = prints[i + 1];
      if (next === undefined) return { print, stance };
      const lifted: IHumanBikeGuidePrint = stance(print.lift);
      return {
        print,
        stance,
        next,
        ankle: AutoMovieEngineVector3.prepareLerp(lifted.ankle, next.ankle),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          lifted.rotation,
          next.rotation,
        ),
      };
    },
  );
  return (t: number): IHumanBikeGuidePrint => {
    for (const { print, stance, next, ankle, rotation } of stands) {
      if (next === undefined || t < print.lift) return stance(t);
      if (t < next.land) {
        const u: number = share((t - print.lift) / (next.land - print.lift));
        const swung: IAutoMovieVector3 = ankle!(u);
        return {
          land: Infinity,
          lift: -Infinity,
          ankle: {
            ...swung,
            y: swung.y + CLEARANCE * Math.sin(Math.PI * u) ** 2,
          },
          rotation: rotation!(u),
        };
      }
    }
    return stands[stands.length - 1]!.stance(t);
  };
}

/**
 * A print with its stance and the swing it leaves by.
 */
interface IStand {
  print: IHumanBikeGuidePrint;
  stance: (t: number) => IHumanBikeGuidePrint;

  /** The print after it, absent for the last. */
  next?: IHumanBikeGuidePrint;
  ankle?: (u: number) => IAutoMovieVector3;
  rotation?: (u: number) => IAutoMovieQuaternion;
}

/**
 * Toe clearance at mid-swing, metres: provisional for a hurried walk.
 */
const CLEARANCE: number = 0.06;
