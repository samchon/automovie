import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { HumanClaspClearance } from "./HumanClaspClearance";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * The clasp candidates an arm may take, and the displayed frames their
 * clearance test reads: of the fits that reach the clasp within `reached`,
 * those in the lowest upper-arm band they attain; every fit when none reaches.
 * Parameter body: The body, unchanged through the search.
 * Parameter side: The offered hand and its arm.
 * Parameter reaches: Every turn's grasp-and-stroke fit, in turn order.
 * Parameter reached: The largest miss that counts as reaching
 * (`HumanClasp.REACHED`), millimetres of the hand.
 * Parameter bands: The upper limits of the upper-arm bands, degrees of the upper
 * arm from hanging (`HumanClasp.BANDS`).
 * Returns: The admitted indices into `reaches`, and the lower arm, hand and
 * digit frames of each admitted fit, world metres.
 */
export function HumanClaspCandidateFrames(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  reaches: readonly IAutoMovieMotionHumanGrasp.IReach[],
  reached: number,
  bands: readonly number[],
): IHumanClaspCandidateFramesResult {
  const all: number[] = reaches.map(
    (_reach: IAutoMovieMotionHumanGrasp.IReach, index: number): number => index,
  );
  const within: number[] = all.filter(
    (index: number): boolean => reaches[index]!.miss <= reached,
  );
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  let indices: number[] = all;
  if (within.length !== 0) {
    const readBand: IHumanPoseBones = preparePoseBones(
      body,
      new Set<AutoMovieHumanoidBone>([`${side}UpperArm`, `${side}LowerArm`]),
    );
    const band: number[] = within.map((index: number): number => {
      const frames: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
        readBand(reaches[index]!.pose, resolution());
      const upper: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frames.get(`${side}LowerArm`)!.worldPosition,
        frames.get(`${side}UpperArm`)!.worldPosition,
      );
      const raised: number =
        (Math.acos(
          Math.max(-1, Math.min(1, -upper.y / AutoMovieEngineVector3.length(upper))),
        ) *
          180) /
        Math.PI;
      const found: number = bands.findIndex(
        (limit: number): boolean => raised <= limit,
      );
      return found === -1 ? bands.length : found;
    });
    const lowest: number = Math.min(...band);
    indices = within.filter(
      (_index: number, position: number): boolean => band[position] === lowest,
    );
  }
  const readContact: IHumanPoseBones = preparePoseBones(
    body,
    HumanClaspClearance.bones(side),
  );
  return {
    indices,
    bones: new Map(
      indices.map(
        (
          index: number,
        ): [number, Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>] => [
          index,
          readContact(reaches[index]!.pose, resolution()),
        ],
      ),
    ),
  };
}

/*
 * The record of `IHumanClaspCandidateFramesResult`'s site.
 */
type IHumanClaspCandidateFramesResult = {
  /*
   * Indices into `reaches` admitted by reach and by the lowest attained
   * upper-arm band.
   */
  indices: number[];
  /*
   * Lower arm, hand and digit frames of each admitted fit, world metres.
   */
  bones: Map<number, Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>>;
};
