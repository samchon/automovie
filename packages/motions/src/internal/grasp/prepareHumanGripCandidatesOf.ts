import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HUMAN_GRIP_CANDIDATES_CONTACT } from "./HUMAN_GRIP_CANDIDATES_CONTACT";
import { HUMAN_GRIP_CANDIDATES_TURNS } from "./HUMAN_GRIP_CANDIDATES_TURNS";
import type { IHumanGripCandidatesClosed } from "./IHumanGripCandidatesClosed";
import type { IHumanGripCandidatesFamily } from "./IHumanGripCandidatesFamily";
import type { IHumanGripCandidatesOf } from "./IHumanGripCandidatesOf";
import { humanGripCandidatesTilts } from "./humanGripCandidatesTilts";
import { prepareHumanGripMaterial } from "./prepareHumanGripMaterial";

/**
 * The candidate family of a grasp (see the namespace).
 * Parameter body: The body.
 * Parameter props: The target, the hand, the grip kind, the symmetry and the start.
 * Returns: The turns, the tilts and the closure each candidate is admitted by.
 */
export function prepareHumanGripCandidatesOf(
  body: IAutoMovieMotionHumanBody,
  props: IHumanGripCandidatesOf,
): IHumanGripCandidatesFamily {
  const own: number[] =
    props.symmetry === "round" && props.grip === "power"
      ? humanGripCandidatesTilts(body, props.side)
      : [0];
  // A straight bar's declared end first, its other end kept apart.
  const bar: boolean = props.length !== undefined && props.length > 0;
  const close: ReturnType<typeof prepareCloseHumanGrip> = prepareCloseHumanGrip(
    body,
    props.side,
    props.grip,
  );
  const clear = props.others === undefined
    ? undefined
    : prepareHumanGripMaterial(
        body,
        props.side,
        props.target.colliders,
        props.others,
      );
  function admitted(
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ): IAutoMovieMotionHumanGrip.ICloseResult | null {
    let result: IAutoMovieMotionHumanGrip.ICloseResult | undefined;
    function closure(): IAutoMovieMotionHumanGrip.ICloseResult {
      result ??= close(wrist, props.target.colliders, props.from, props.others);
      return result;
    }
    // An authored start can include non-digit joints. Preserve its complete
    // placement before judging the palm in that case.
    if (clear !== undefined && !clear(wrist,
      props.from === undefined ? () => closure().joints : closure().joints,
    )) return null;
    result = closure();
    return Object.values(result.gaps).some(
      (gap: number | undefined): boolean =>
        gap !== undefined && gap < -HUMAN_GRIP_CANDIDATES_CONTACT,
    ) ? null : result;
  }
  return {
    turns: HUMAN_GRIP_CANDIDATES_TURNS[props.symmetry],
    tilts: own,
    other: bar ? own.map((tilt: number): number => tilt + 180) : [],
    admitted,
    accepts: (wrist: IAutoMovieMotionHumanHand.IWrist): boolean => admitted(wrist) !== null,
    closed: (
      wrist: IAutoMovieMotionHumanHand.IWrist,
    ): IHumanGripCandidatesClosed | null => {
      const result: IAutoMovieMotionHumanGrip.ICloseResult | null = admitted(
        wrist,
      );
      if (result === null) return null;
      const unturn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
        wrist.rotation,
      );
      return {
        digits: result.joints,
        gaps: result.gaps,
        line: {
          point: AutoMovieCoreQuaternion.rotateVector(
            unturn,
            AutoMovieCoreVector3.subtract(props.target.point, wrist.point),
          ),
          axis: AutoMovieCoreVector3.normalize(
            AutoMovieCoreQuaternion.rotateVector(unturn, props.target.axis),
          ),
        },
      };
    },
  };
}
