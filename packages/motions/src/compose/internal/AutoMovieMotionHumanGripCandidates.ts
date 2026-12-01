import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HumanGraspHand } from "../../handling/internal/HumanGraspHand";
import { HumanGrip } from "../../handling/internal/HumanGrip";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";

/*
 * The grasps a hand may take an affordance by: the family a grasp search
 * ranks, each candidate admitted only where the hand's closure on the object
 * ends clear of it (Miller and Allen 2004, IEEE Robot. Autom. Mag. 11(4):110:
 * the grasps that collide with the object are rejected).
 *
 * - Turns about the wrapped axis, by the affordance's symmetry: a `round`
 *   part every 15 degrees, `half` 0 and 180, `none` 0 (`TURNS`).
 * - Tilts about the approach: a `round` part in a `power` grip from 0 to the
 *   palm's own diagonal the part lies along, from the hypothenar to the web
 *   between the thumb and the index finger (Napier 1956; Young 2003, J. Anat.
 *   202:165; `HumanGraspHand.oblique`), every 15 degrees and the diagonal
 *   itself; 0 otherwise. Every tilt is a candidate from the start. A straight
 *   bar (a declared `length`) may be taken end for end, a half turn about the
 *   approach that keeps the palm on the same face. Its tilts are the declared
 *   end's, and the other end's tilts are kept apart (`other`), searched only
 *   where no grasp of the declared end is admitted, as GraspIt's planner
 *   widens its search only when the ranked grasps fail
 *   (`motionHumanGripChoice`).
 * - `closed`: the closure (`HumanGrip.close`) at a candidate's wrist, or
 *   `null` where a closing digit ends deeper in the object than `CONTACT`; the
 *   wrapped part's line in the closed hand's rest frame, so a freedom about
 *   the part turns about the line the hand actually holds.
 *
 * Its records stay inside the private layer: no public command returns them.
 */

/* How deep a closing digit may end in the object, metres: the arm solver's tolerance. */
export const HUMAN_GRIP_CANDIDATES_CONTACT: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

/* The step a round grip's turns and tilts are tried at, degrees. */
export const HUMAN_GRIP_CANDIDATES_STEP: number = 15;

/*
 * The turns about the wrapped axis a grip is taken at, degrees, by its
 * declared symmetry: any side of a round grip, in steps of `STEP`; the two
 * sides of a half-symmetric one; only the declared side of the rest.
 */
export const HUMAN_GRIP_CANDIDATES_TURNS: Readonly<
  Record<NonNullable<IAutoMovieAffordance["symmetry"]>, readonly number[]>
> = {
  round: Array.from(
    { length: 360 / HUMAN_GRIP_CANDIDATES_STEP },
    (_: unknown, i: number): number => -180 + HUMAN_GRIP_CANDIDATES_STEP * i,
  ),
  half: [0, 180],
  none: [0],
};

/*
 * The tilts a round part is taken at in a power grip, degrees: from the
 * untilted grasp to the palm's diagonal (`oblique`), every `STEP` and the
 * diagonal itself, the untilted first.
 */
export function humanGripCandidatesTilts(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number[] {
  const diagonal: number = humanGripCandidatesOblique(body, side);
  const steps: number = Math.max(1, Math.ceil(Math.abs(diagonal) / HUMAN_GRIP_CANDIDATES_STEP));
  return Array.from(
    { length: steps + 1 },
    (_: unknown, i: number): number => (diagonal * i) / steps,
  );
}

/* What a grasp's candidates are drawn for. */
export interface IHumanGripCandidatesOf {
  /* The grasp target: its point, approach, wrapped axis and colliders, world. */
  target: IAutoMovieMotionHumanGrasp.ITarget;
  /* The hand. */
  side: AutoMovieHumanSide;
  /* The grip kind. */
  grip: AutoMovieGripKind;
  /* The affordance's symmetry about its wrapped axis. */
  symmetry: NonNullable<IAutoMovieAffordance["symmetry"]>;
  /* The digit angles each closure starts from; the rest hand when absent. */
  from?: IAutoMovieMotionHumanPosture["joints"];
  /*
   * The affordance's declared length, metres: a straight bar, whose two
   * ends are alike, so the hand may take it end for end. None for a part
   * with no length.
   */
  length?: number;
}

/* The family a search ranks. */
export interface IHumanGripCandidatesFamily {
  /* Turns about the wrapped axis, degrees, the untilted first. */
  turns: readonly number[];
  /* Tilts about the approach, degrees, the untilted first: the declared end's. */
  tilts: readonly number[];
  /*
   * A straight bar's other end's tilts, degrees, searched only where none of
   * `tilts` is admitted; none for any other part.
   */
  other: readonly number[];
  /*
   * The hand closed at a candidate's wrist, or `null` where it ends inside
   * the object.
   */
  closed(wrist: IAutoMovieMotionHumanHand.IWrist): IHumanGripCandidatesClosed | null;
}

/* A candidate's closed hand. */
export interface IHumanGripCandidatesClosed {
  /* The hand's closed angles, clinical degrees. */
  digits: IAutoMovieMotionHumanPosture["joints"];
  /* Each closing digit's end gap to the object, metres, none below `-CONTACT`. */
  gaps: Partial<Record<IAutoMovieMotionHumanGrip.Digit, number>>;
  /* The wrapped part's line in the closed hand's rest frame, from the wrist. */
  line: IAutoMovieMotionHumanGrip.ILine;
}

/*
 * The candidate family of a grasp (see the namespace).
 * Parameter body: The body.
 * Parameter props: The target, the hand, the grip kind, the symmetry and the start.
 * Returns: The turns, the tilts and the closure each candidate is admitted by.
 */
export function humanGripCandidatesOf(body: IAutoMovieMotionHumanBody, props: IHumanGripCandidatesOf): IHumanGripCandidatesFamily {
  const own: number[] =
    props.symmetry === "round" && props.grip === "power"
      ? humanGripCandidatesTilts(body, props.side)
      : [0];
  // A straight bar's declared end first, its other end kept apart.
  const bar: boolean = props.length !== undefined && props.length > 0;
  return {
    turns: HUMAN_GRIP_CANDIDATES_TURNS[props.symmetry],
    tilts: own,
    other: bar ? own.map((tilt: number): number => tilt + 180) : [],
    closed: (wrist: IAutoMovieMotionHumanHand.IWrist): IHumanGripCandidatesClosed | null => {
      const result: IAutoMovieMotionHumanGrip.ICloseResult = HumanGrip.close(
        body,
        props.side,
        props.grip,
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

/*
 * The tilt about the approach that lays a wrapped part along the power
 * grip's own diagonal, degrees (`HumanGraspHand.oblique`).
 */
export function humanGripCandidatesOblique(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  return HumanGraspHand.oblique(body, side);
}

