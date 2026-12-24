import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { ICover } from "./ICover";
import { coverDistance } from "./coverDistance";
import { isUnbounded } from "./isUnbounded";
import { saySeconds } from "./saySeconds";

/**
 * One finding for a target that nobody reaches, with the distance that is left.
 *
 * What bounds a movement is told for all the time that it has. Just after it left, its
 * change of speed would always be the answer.
 *
 * @param second The reading at which the least distance was left. Between two readings it
 *   may be less, so the finding says about how much.
 * @param left That distance, metres.
 * @param recedes Speed of the target away from them at the end, metres per second.
 */
export function missedMeeting(
  { goers, interval }: AutoMovieKinematicsMeetingTime.IProps,
  second: number,
  left: number,
  recedes: number,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const metres: string = `${Number(left.toPrecision(3))} m`;
  const bounds: readonly string[] = goers.flatMap(
    (goer: AutoMovieKinematicsMeetingTime.IGoer): readonly string[] => {
      if (goer.leaves >= interval.end)
        return [`its leaving at ${saySeconds(goer.leaves)}`];
      if (isUnbounded(goer)) return [];
      const { limit }: ICover = coverDistance(goer, interval.end - goer.leaves, recedes);
      switch (limit) {
        case "speed":
          return [`the greatest speed of ${goer.speed} m/s`];
        case "change":
          return ["the greatest gain and loss of speed"];
        case "wish":
          return ["the time that it wants"];
      }
    },
  );
  return stagedFinding("AutoMovieKinematicsMeetingTime.find", {
    kind: "missed",
    value: left,
    expected: `A meeting between ${saySeconds(interval.start)} and ${saySeconds(interval.end)}`,
    reason: `The target is never reached. At ${saySeconds(second)} about ${metres} are left, and that second is taken. ${goers.length === 1 ? "What goes there is" : "Those that go are"} bounded by ${[...new Set(bounds)].join(" and ")}.`,
    fix: "Let it leave earlier, let the target come nearer or later, or give more time.",
  });
}
