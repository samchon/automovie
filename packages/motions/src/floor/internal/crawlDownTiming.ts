import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * Time the crawl's support-transfer keys by cumulative limb-joint travel. The
 * first descent fixes the pace at the supplied sitting duration.
 * Parameter body: The unchanged performer.
 * Parameter keys: Ordered support-transfer postures, with a nonzero first
 * transition.
 * Parameter sit: Seconds assigned to the first transition.
 * Returns: Each key's seconds from the first, starting at zero.
 */
export function crawlDownTiming(
  body: IAutoMovieMotionHumanBody,
  keys: readonly IAutoMovieMotionHumanPosture[],
  sit: number,
): number[] {
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  const frames: IHumanPoseBones = preparePoseBones(
    body,
    DEMAND,
  );
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>[] = keys.map(
    (key: IAutoMovieMotionHumanPosture): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =>
      frames(
        resolveHumanPosture(body, key, undefined, undefined).pose,
      ),
  );
  const travel: number[] = [0];
  for (let i: number = 1; i < bones.length; i++)
    travel.push(
      travel[i - 1]! +
        TRAVELLING.reduce(
          (sum: number, bone: AutoMovieHumanoidBone): number =>
            sum +
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                bones[i]!.get(bone)!.worldPosition,
                bones[i - 1]!.get(bone)!.worldPosition,
              ),
            ),
          0,
        ),
    );
  return travel.map(
    (distance: number): number => (sit * distance) / travel[1]!,
  );
}

/*
 * Preserve the original left-then-right limb reduction order.
 */
const TRAVELLING: readonly AutoMovieHumanoidBone[] = (
  ["left", "right"] as const
).flatMap((side: AutoMovieHumanSide): AutoMovieHumanoidBone[] => [
  `${side}UpperLeg`,
  `${side}LowerLeg`,
  `${side}Foot`,
  `${side}UpperArm`,
  `${side}LowerArm`,
  `${side}Hand`,
]);

/*
 * FK returns the same twelve travel joints used by the ordered reduction.
 */
const DEMAND: ReadonlySet<AutoMovieHumanoidBone> = new Set(TRAVELLING);
