import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement/index";
import { prepareGuideHumanSharedCarry } from "../../assisted-transitions/prepareGuideHumanSharedCarry";
import { prepareHumanHoldCarrier } from "../../assisted-transitions/prepareHumanHoldCarrier";
import { prepareSolveHumanHoldMoved } from "../../assisted-transitions/prepareSolveHumanHoldMoved";
import { prepareFrame as humanPropFlightPrepareFrame } from "../../human-performance-reading/human-prop-flight/prepareFrame";
import { readHumanPerformancePerson } from "../../human-performance-reading/readHumanPerformancePerson";
import { continuesHumanDrive } from "../../object-articulation/continuesHumanDrive";
import { seatHumanDrivenGrip } from "../../object-articulation/seatHumanDrivenGrip";
import { bindHumanGripFrame } from "../../object-grips/bindHumanGripFrame";
import { placeHumanHeldProp } from "../../object-grips/placeHumanHeldProp";
import { prepareObjectHeldFit as prepareHumanObjectHeldFit } from "../../motion-compiler/grip/prepareObjectHeldFit";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanCustody } from "../../prop-custody/IHumanCustody";
import { selectHumanCustody } from "../../prop-custody/selectHumanCustody";
import { prepareRefuseHumanMountCycle } from "../../rider-placement/prepareRefuseHumanMountCycle";
import { prepareReadHumanGrips } from "../prepareReadHumanGrips";
import { prepareDeclared } from "./prepareDeclared";

/*
 * A prop's world frame as the grips that hold it carry it: the reader
 * `HumanPerformanceRead.prepareProp` documents and delegates to, split from it so the
 * hold's reading, with a grip's in-hand motion, has a file of its own.
 *
 * A grip window that declares an in-hand motion (`HumanContactWindow.inHand`)
 * moves the prop within the hand: at a share s of the window, the prop's frame
 * in the hand is the motion's displacement d(s) composed before the offset
 * stored at closure, its position R_d p + t_d and its rotation R_d R, so d(0),
 * the identity, leaves the stored offset unchanged and the prop never jumps
 * when the grip closes.
 */

/**
 * A prop's frame on the actions placed so far, while the schedule is resolved
 * and until the performance prepares it (`prepareHumanPropFrame`). A root
 * path owns the prop through its cut or stop. Later custody starts from
 * that endpoint. Pending grip seats are solved only if the path has yielded.
 * Exact grips can return to this reader while their final seats are being
 * solved. Playback uses their prepared seats and carriers instead.
 *
 * @param self The performance's state.
 * @param subject The prop.
 * @returns The reader of its frame at a film second, with the performer
 * reading the prop and their own bones, if any, and the socket chain's samples
 * read so far.
 */
export function preparePlaced(
  self: IHumanPerformanceState,
  subject: string,
): (
  t: number,
  own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
  path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
) => IAutoMovieRigidTransform {
  const refuse: ReturnType<typeof prepareRefuseHumanMountCycle> =
    prepareRefuseHumanMountCycle(subject);
  const declared: () => IAutoMovieMotionHumanPerformanceState.IPropState =
    prepareDeclared(self, subject);
  const collected: ReturnType<typeof prepareReadHumanGrips> =
    prepareReadHumanGrips(self, subject);
  const flying: ReturnType<typeof humanPropFlightPrepareFrame> =
    humanPropFlightPrepareFrame(self, subject);
  const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
    prepareGuideHumanSharedCarry(
      findHumanProp(self, subject)?.sharedCarry ?? [],
    );
  return (
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): IAutoMovieRigidTransform => {
    refuse(t, path);

    const { prop, driven, custody: indexed } = declared();
    if (prop.motion !== undefined) return prop.motion(t);
    const drive: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined =
      driven?.at(t);
    if (drive !== undefined && t < drive.end) return drive.frame(t);
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
      collected();
    const select: (at: number, takeSocket: boolean) => IHumanCustody =
      indexed ??
      ((at: number, takeSocket: boolean): IHumanCustody =>
        selectHumanCustody(grips, at, takeSocket));
    const custody: IHumanCustody = select(t, own !== undefined);
    const { active, steady, released, since } = custody;

    // A launch after the latest grip's start sets the prop flying, and it
    // flies until a later grip takes it (a grip, then a worn bone,
    // then a flight or its rest).
    const settled: number = drive?.end ?? -Infinity;
    const flown: IAutoMovieRigidTransform | undefined = flying(
      t,
      Math.max(settled, since),
    );
    if (flown !== undefined) return flown;
    const episode:
      | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
      | undefined = guided(t, custody);
    if (episode !== undefined && episode.start >= settled)
      return episode.frame(t);
    const window: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
      active ?? released;
    const resumed: boolean =
      drive !== undefined &&
      window !== undefined &&
      t > settled &&
      continuesHumanDrive(window, drive);
    if (
      drive !== undefined &&
      (window === undefined || (window.start < settled && !resumed))
    )
      return drive.frame(settled);
    if (window === undefined) return prop.frame;
    const time: number = Math.min(t, window.end);
    const visited: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] =
      [...path, { subject, time: t }];
    function moved(
      w: IAutoMovieMotionHumanPerformanceState.IGrip,
      hand: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform {
      const grip: IAutoMovieMotionHumanPerformanceState.IGrip =
        drive !== undefined && resumed && continuesHumanDrive(w, drive)
          ? seatHumanDrivenGrip(
              w,
              drive,
              prepareHumanHoldCarrier(self, w)(settled, undefined, visited),
            )
          : w;
      return prepareSolveHumanHoldMoved({
        state: self,
        prop: subject,
        grips,
        grip,
        time: t,
        path,
      })(time, hand);
    }
    // Carried by the performer reading it: their own body as the read gives it.
    function handOf(
      w: IAutoMovieMotionHumanPerformanceState.IGrip,
    ): IAutoMovieRigidTransform {
      if (
        own === undefined ||
        active === undefined ||
        w.mount !== undefined ||
        w.subject !== own.subject
      ) {
        return prepareHumanHoldCarrier(self, w)(time, own, visited);
      }
      const body: IAutoMovieMotionHumanBody = readHumanPerformancePerson(
        self,
        own.subject,
      ).performer.body;
      const read: ReturnType<typeof bindHumanGripFrame> =
        bindHumanGripFrame(body, w);
      return read.frame(own.bones(read.index));
    }
    function fit(
      a: IAutoMovieMotionHumanPerformanceState.IGrip,
      b: IAutoMovieMotionHumanPerformanceState.IGrip,
    ): IAutoMovieRigidTransform {
      const handA: IAutoMovieRigidTransform = handOf(a);
      const offsetA: IAutoMovieRigidTransform = moved(a, handA);
      const handB: IAutoMovieRigidTransform = handOf(b);
      const offsetB: IAutoMovieRigidTransform = moved(b, handB);
      return prepareHumanObjectHeldFit(offsetA, offsetB)(handA, handB);
    }
    // Taken in both of the performer's hands at once, it is one rigid thing
    // between the two fists; a hand closing on it later only steadies it.
    if (
      steady !== undefined &&
      window === active &&
      Math.abs(steady.start - active.start) <= 1e-6 &&
      (!resumed || continuesHumanDrive(steady, drive!))
    )
      return fit(window, steady);

    // Freeze the same fitted pose when a simultaneous two-hand grip ends,
    // rather than changing to one hand's implied pose at the release.
    if (
      active === undefined &&
      window.bone === undefined &&
      window.mount === undefined
    ) {
      const ending: IHumanCustody = select(time, false);
      if (
        ending.active?.end === time &&
        ending.steady?.end === time &&
        Math.abs(ending.active.start - ending.steady.start) <= 1e-6 &&
        (!resumed ||
          (continuesHumanDrive(ending.active, drive!) &&
            continuesHumanDrive(ending.steady, drive!)))
      )
        return fit(ending.active, ending.steady);
    }
    const hand: IAutoMovieRigidTransform = handOf(window);
    return placeHumanHeldProp(hand, moved(window, hand));
  };
}
