import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { HumanClaspClearance } from "./HumanClaspClearance";

/*
 * The clasp candidates an arm may take, and the displayed frames their
 * clearance test reads: of the fits that reach the clasp within `reached`,
 * those in the lowest upper-arm band they attain; every fit when none reaches.
 * Parameter body: The body, unchanged through the search.
 * Parameter side: The offered hand and its arm.
 * Parameter reached: The largest miss that counts as reaching
 * (`HumanClasp.REACHED`), millimetres of the hand.
 * Parameter bands: The upper limits of the upper-arm bands, degrees of the upper
 * arm from hanging (`HumanClasp.BANDS`).
 * Returns: From every turn's grasp-and-stroke fit, in turn order, the admitted
 * indices into it, and the lower arm, hand and digit frames of each admitted
 * fit, world metres.
 */
export function prepareHumanClaspCandidateFrames(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  reached: number,
  bands: readonly number[],
): (
  reaches: readonly IAutoMovieMotionHumanGrasp.IReach[],
) => IHumanClaspCandidateFramesResult {
  const readBand: IHumanPoseBones = preparePoseBones(body, [
    `${side}UpperArm`,
    `${side}LowerArm`,
  ]);
  const lowerArm: number = AutoMovieEngineBoneIndex[`${side}LowerArm`];
  const upperArm: number = AutoMovieEngineBoneIndex[`${side}UpperArm`];
  const readContact: IHumanPoseBones = preparePoseBones(
    body,
    HumanClaspClearance.bones(side),
  );
  const bandAt: (raised: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      bands.length,
      (index: number): number => bands[index]!,
    );
  return (
    reaches: readonly IAutoMovieMotionHumanGrasp.IReach[],
  ): IHumanClaspCandidateFramesResult => {
    const all: number[] = reaches.map(
    (_reach: IAutoMovieMotionHumanGrasp.IReach, index: number): number => index,
  );
    const within: number[] = all.filter(
      (index: number): boolean => reaches[index]!.miss <= reached,
    );
    let indices: number[] = all;
    if (within.length !== 0) {
      const band: number[] = within.map((index: number): number => {
      const frames: IAutoMovieResolvedBones = readBand(reaches[index]!.pose);
      const upper: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frames[lowerArm]!.worldPosition,
        frames[upperArm]!.worldPosition,
      );
      const raised: number =
        (Math.acos(
          Math.max(
            -1,
            Math.min(1, -upper.y / AutoMovieEngineVector3.length(upper)),
          ),
        ) *
          180) /
        Math.PI;
      return bandAt(raised);
    });
      const lowest: number = Math.min(...band);
      indices = within.filter(
      (_index: number, position: number): boolean => band[position] === lowest,
    );
    }
    return {
      indices,
      bones: indices.map((index: number): IAutoMovieResolvedBones =>
        readContact(reaches[index]!.pose),
      ),
    };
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
   * Lower arm, hand and digit frames of each admitted fit, world metres, in the
   * order of `indices`.
   */
  bones: IAutoMovieResolvedBones[];
};
