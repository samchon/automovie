import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareCloseHumanGrip } from "./prepareCloseHumanGrip";
import { HUMAN_GRIP_CANDIDATES_CONTACT } from "./HUMAN_GRIP_CANDIDATES_CONTACT";
import { HUMAN_GRIP_CANDIDATES_TURNS } from "./HUMAN_GRIP_CANDIDATES_TURNS";
import { humanGripCandidatesTilts } from "./humanGripCandidatesTilts";
import type { IHumanGripCandidatesOf } from "./IHumanGripCandidatesOf";
import type { IHumanGripCandidatesFamily } from "./IHumanGripCandidatesFamily";
import type { IHumanGripCandidatesClosed } from "./IHumanGripCandidatesClosed";

/*
 * The candidate family of a grasp (see the namespace).
 * Parameter body: The body.
 * Parameter props: The target, the hand, the grip kind, the symmetry and the start.
 * Returns: The turns, the tilts and the closure each candidate is admitted by.
 */
export function prepareHumanGripCandidatesOf(body: IAutoMovieMotionHumanBody, props: IHumanGripCandidatesOf): IHumanGripCandidatesFamily {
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
  return {
    turns: HUMAN_GRIP_CANDIDATES_TURNS[props.symmetry],
    tilts: own,
    other: bar ? own.map((tilt: number): number => tilt + 180) : [],
    closed: (wrist: IAutoMovieMotionHumanHand.IWrist): IHumanGripCandidatesClosed | null => {
      const result: IAutoMovieMotionHumanGrip.ICloseResult = close(
        wrist,
        props.target.colliders,
        props.from,
      );
      if (
        Object.values(result.gaps).some(
          (gap: number | undefined): boolean =>
            gap !== undefined && gap < -HUMAN_GRIP_CANDIDATES_CONTACT,
        )
      )
        return null;
      const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        wrist.rotation,
      );
      return {
        digits: result.joints,
        gaps: result.gaps,
        line: {
          point: AutoMovieEngineQuaternion.rotateVector(
            unturn,
            AutoMovieEngineVector3.subtract(props.target.point, wrist.point),
          ),
          axis: AutoMovieEngineVector3.normalize(
            AutoMovieEngineQuaternion.rotateVector(unturn, props.target.axis),
          ),
        },
      };
    },
  };
}
