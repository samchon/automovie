import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGraspHand } from "../../handling/internal/HumanGraspHand";
import { HumanGrip } from "../../handling/internal/HumanGrip";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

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
 *   bar (a declared `length`) is taken from the end on the arm's own side
 *   (`end`), a half turn about the approach added to every tilt.
 * - `closed`: the closure (`HumanGrip.close`) at a candidate's wrist, or
 *   `null` where a closing digit ends deeper in the object than `CONTACT`; the
 *   wrapped part's line in the closed hand's rest frame, so a freedom about
 *   the part turns about the line the hand actually holds.
 *
 * Its records stay inside the private layer: no public command returns them.
 */
export namespace AutoMovieMotionHumanGripCandidates {
  /* How deep a closing digit may end in the object, metres: the arm solver's tolerance. */
  export const CONTACT: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  /* The step a round grip's turns and tilts are tried at, degrees. */
  export const STEP: number = 15;

  /*
   * The turns about the wrapped axis a grip is taken at, degrees, by its
   * declared symmetry: any side of a round grip, in steps of `STEP`; the two
   * sides of a half-symmetric one; only the declared side of the rest.
   */
  export const TURNS: Readonly<
    Record<NonNullable<IAutoMovieAffordance["symmetry"]>, readonly number[]>
  > = {
    round: Array.from(
      { length: 360 / STEP },
      (_: unknown, i: number): number => -180 + STEP * i,
    ),
    half: [0, 180],
    none: [0],
  };

  /*
   * The tilts a round part is taken at in a power grip, degrees: from the
   * untilted grasp to the palm's diagonal (`oblique`), every `STEP` and the
   * diagonal itself, the untilted first.
   */
  export function tilts(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): number[] {
    const diagonal: number = oblique(body, side);
    const steps: number = Math.max(1, Math.ceil(Math.abs(diagonal) / STEP));
    return Array.from(
      { length: steps + 1 },
      (_: unknown, i: number): number => (diagonal * i) / steps,
    );
  }

  /* What a grasp's candidates are drawn for. */
  export interface IOf {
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
     * The affordance's declared length, metres: a straight bar the hand may
     * take end for end (`end`). None for a part with no length.
     */
    length?: number;
    /*
     * The posture the hand reaches the grasp from, which sides a straight
     * bar's grasp (`end`); the declared end when absent.
     */
    posture?: IAutoMovieMotionHumanPosture;
  }

  /* The family a search ranks. */
  export interface IFamily {
    /* Turns about the wrapped axis, degrees, the untilted first. */
    turns: readonly number[];
    /* Tilts about the approach, degrees, 0 first. */
    tilts: readonly number[];
    /*
     * The hand closed at a candidate's wrist, or `null` where it ends inside
     * the object.
     */
    closed(wrist: IAutoMovieMotionHumanHand.IWrist): IClosed | null;
  }

  /* A candidate's closed hand. */
  export interface IClosed {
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
  export function of(body: IAutoMovieMotionHumanBody, props: IOf): IFamily {
    const flip: number = end(body, props);
    return {
      turns: TURNS[props.symmetry],
      tilts: (props.symmetry === "round" && props.grip === "power"
        ? tilts(body, props.side)
        : [0]
      ).map((tilt: number): number => tilt + flip),
      closed: (wrist: IAutoMovieMotionHumanHand.IWrist): IClosed | null => {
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
              gap !== undefined && gap < -CONTACT,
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
   * The end a straight bar is taken from, as a tilt about the approach,
   * degrees: 0 for the declared end, 180 for the other. A bar's two ends are
   * alike, so the hand may take it either way round with the palm on the same
   * face; the hand takes it from the arm's own side, its fingers reaching away
   * from the shoulder and the wrist the nearer, as master's door and ride
   * holds turned the fingers across the bar the way the body faced
   * (`HumanMountRider.hold`'s `across`: `dot(cross(axis, normal), forward)`).
   * The shoulder, not the heading alone, sides it, so a bar across the body's
   * height below the shoulder (a car's low door handle, whose fingers lie
   * vertical and square to the heading) is taken from above as well. One end
   * is chosen, so the family's size and its ranking are unchanged.
   * Parameter body: The body.
   * Parameter props: The target, the hand, the bar's length and the posture.
   * Returns: 0 or 180.
   */
  export function end(body: IAutoMovieMotionHumanBody, props: IOf): number {
    if (
      props.posture === undefined ||
      props.length === undefined ||
      !(props.length > 0)
    )
      return 0;
    const bone: AutoMovieHumanoidBone = `${props.side}UpperArm`;
    const requested: ReadonlySet<AutoMovieHumanoidBone> = new Set([bone]);
    const shoulder: IAutoMovieVector3 = poseBones(
      body,
      resolveHumanPosture.seeded(
        body,
        props.posture,
        undefined,
        {},
        undefined,
        requested,
      ).pose,
      undefined,
      requested,
    ).get(bone)!.worldPosition;
    const hand: ReturnType<typeof HumanGraspHand.prepare> =
      HumanGraspHand.prepare(body, props.side);
    const declared: number = AutoMovieEngineVector3.distance(
      hand(props.target, 0).point,
      shoulder,
    );
    const other: number = AutoMovieEngineVector3.distance(
      hand(props.target, 180).point,
      shoulder,
    );
    return other < declared ? 180 : 0;
  }

  /*
   * The tilt about the approach that lays a wrapped part along the power
   * grip's own diagonal, degrees (`HumanGraspHand.oblique`).
   */
  export function oblique(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): number {
    return HumanGraspHand.oblique(body, side);
  }
}
