import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { Rooms } from "./prepare-floor-arm-clearance/Rooms";
import { prepareCleared } from "./prepare-floor-arm-clearance/prepareCleared";
import { prepareRooms } from "./prepare-floor-arm-clearance/prepareRooms";
import { prepareSamples } from "./prepareSamples";
import { reaches } from "./reaches";

/**
 * Prepare the clearance of one floor law's key-to-key blends.
 *
 * Each blend's two keys and evenly spaced blends between them are read here,
 * as many as `samples` shows keep any dip between two readings within the
 * audit's self-penetration allowance; a blend whose arms stay within their
 * allowance at every one of those is left exactly as blended, so only a blend
 * that carries an arm through the body pays a posture resolve per query.
 * Parameter body: The body.
 * Parameter keys: Each blend's posture at a weight, in the law's key order, the
 * reader the blend is read by.
 * Returns: Each blend's reader at a weight, in the same order, with its arms
 * kept within the keys' blended room.
 */
export function prepareFloorArmClearance(
  body: IAutoMovieMotionHumanBody,
  keys: readonly ((weight: number) => IAutoMovieMotionHumanPosture)[],
): ((weight: number) => IAutoMovieMotionHumanPosture)[] {
  const samples: ReturnType<typeof prepareSamples> = prepareSamples(
    reaches(body),
  );
  const rooms: (posture: IAutoMovieMotionHumanPosture) => Rooms =
    prepareRooms(body);
  const cleared: ReturnType<typeof prepareCleared> = prepareCleared(body);
  return keys.map(
    (
      keyed: (weight: number) => IAutoMovieMotionHumanPosture,
    ): ((weight: number) => IAutoMovieMotionHumanPosture) => {
      const first: IAutoMovieMotionHumanPosture = keyed(0);
      const last: IAutoMovieMotionHumanPosture = keyed(1);
      const from: Rooms = rooms(first);
      const to: Rooms = rooms(last);
      const left: number = to.left - from.left;
      const right: number = to.right - from.right;
      function allowed(weight: number): Rooms {
        return {
          left: from.left + left * weight,
          right: from.right + right * weight,
        };
      }
      const count: number = samples(first, last);
      let flagged: boolean = false;
      for (let i: number = 1; i < count && !flagged; i++) {
        const weight: number = i / count;
        const read: Rooms = rooms(keyed(weight));
        const limit: Rooms = allowed(weight);
        flagged = read.left > limit.left || read.right > limit.right;
      }
      return flagged
        ? (weight: number): IAutoMovieMotionHumanPosture => {
            const posture: IAutoMovieMotionHumanPosture = keyed(weight);
            return weight <= 0 || weight >= 1
              ? posture
              : cleared(posture, allowed(weight));
          }
        : keyed;
    },
  );
}
