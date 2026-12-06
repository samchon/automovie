import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  readHumanPerformancePerson,
} from "../human-performance-reading/readHumanPerformancePerson";
import { prepareReadHumanGrips } from "../human-contact-windows/prepareReadHumanGrips";
import { refuseHumanSharedCarry } from "./refuseHumanSharedCarry";
import { prepareProp as humanPerformanceHoldPrepareProp } from "../human-contact-windows/human-performance-hold/prepareProp";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * Admit every declared shared carry against the realized segments and their
 * custody: each role is a played grip on its handle with its closure, settle
 * and release cues; no other carrier holds the prop over the interval; no
 * launch takes it then; and the prepared path begins at the prop's displayed
 * closure frame.
 */
export function admitHumanSharedCarry(
  self: IHumanPerformanceState,
): void {
  const segments: IAutoMovieMotionHumanSegment[] = [
    ...self.people,
  ].flatMap(
    (person: IAutoMovieMotionHumanSegment.IPerson): IAutoMovieMotionHumanSegment[] => [
      ...person.segments,
      ...person.overlays,
    ],
  );
  for (const { sharedCarry } of self.props)
    for (const episode of sharedCarry) {
      for (const role of episode.roles) admitRole(self, episode, role);
      const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
        prepareReadHumanGrips(self, episode.prop)();
      if (
        grips.some(
          (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            grip.start < episode.end &&
            grip.end > episode.start &&
            (grip.bone !== undefined ||
              grip.mount !== undefined ||
              grip.inHand !== undefined ||
              !episode.roles.some(
                (
                  role: IAutoMovieMotionHumanSharedCarry.IPreparedRole,
                ): boolean =>
                  role.subject === grip.subject &&
                  role.hand === grip.side &&
                  role.start <= grip.start + SHARED_CLOCK &&
                  grip.end <= role.end + SHARED_CLOCK,
              )),
        )
      )
        refuseHumanSharedCarry(
          episode,
          "remove the conflicting carrier from the shared interval",
        );
      if (
        segments.some((segment: IAutoMovieMotionHumanSegment): boolean =>
          segment.motion.launches.some(
            (launch: IAutoMovieMotionPropLaunch): boolean => {
              const time: number = segment.offset + launch.time;
              return (
                launch.prop === episode.prop &&
                segment.entryTime <= time &&
                time <= segment.end &&
                episode.start <= time &&
                time < episode.end
              );
            },
          ),
        )
      )
        refuseHumanSharedCarry(
          episode,
          "place the prop's launch outside the shared interval",
        );
      const previous: IAutoMovieRigidTransform = humanPerformanceHoldPrepareProp(
        self,
        episode.prop,
      )(episode.start);
      const first: IAutoMovieRigidTransform = episode.frame(episode.start);
      if (
        AutoMovieEngineVector3.distance(previous.position, first.position) >
          1e-6 ||
        AutoMovieEngineQuaternion.angle(previous.rotation, first.rotation) >
          0.001
      )
        refuseHumanSharedCarry(
          episode,
          "begin the prepared path at the prop's displayed closure frame",
        );
    }
}

/**
 * Use the realized segment and its named material grip, not a nominal event.
 */
function admitRole(
  self: IHumanPerformanceState,
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  role: IAutoMovieMotionHumanSharedCarry.IPreparedRole,
): void {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    readHumanPerformancePerson(self, role.subject);
  const matches: IAutoMovieMotionHumanSegment[] = [
    ...person.segments,
    ...person.overlays,
  ].filter(
    (segment: IAutoMovieMotionHumanSegment): boolean =>
      segment.id === role.anchor,
  );
  const segment: IAutoMovieMotionHumanSegment | undefined = matches[0];
  if (
    matches.length !== 1 ||
    segment === undefined ||
    role.start < segment.entryTime - SHARED_CLOCK ||
    role.end > segment.end + SHARED_CLOCK
  )
    refuseHumanSharedCarry(
      episode,
      "play each named role through its complete grip and displayed verification",
    );
  const { offset: start, motion }: IAutoMovieMotionHumanSegment = segment;
  const hand: "leftHand" | "rightHand" =
    role.hand === "left" ? "leftHand" : "rightHand";
  const contacts: IAutoMovieMotionHumanPreparedContact[] =
    motion.contacts.filter(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.kind === "grip" &&
        contact.part === hand &&
        contact.support.kind === "prop" &&
        contact.support.carries !== false &&
        contact.support.subject === episode.prop &&
        contact.support.point === role.handle &&
        sameSharedSecond(
          Math.max(segment.entryTime, start + contact.start * motion.end),
          role.start,
        ) &&
        sameSharedSecond(
          Math.min(segment.end, start + contact.end * motion.end),
          role.end,
        ),
    );
  const cues: readonly ICue[] = [
    { name: "gripClosed", time: role.start },
    { name: "settled", time: episode.settled },
    { name: "release", time: role.end },
  ];
  if (
    contacts.length !== 1 ||
    cues.some(
      (cue: ICue): boolean =>
        motion.events.filter(
          (event: IAutoMovieMotionEvent): boolean =>
            event.name === cue.name &&
            sameSharedSecond(start + event.time, cue.time),
        ).length !== 1,
    )
  )
    refuseHumanSharedCarry(
      episode,
      "match the played hand, handle and closure, settle and release seconds",
    );
}

/**
 * Placed event shares and grip shares use the same film clock tolerance.
 */
function sameSharedSecond(a: number, b: number): boolean {
  return Math.abs(a - b) <= SHARED_CLOCK;
}

/**
 * A role's cue and the film second it must fall on.
 */
interface ICue {
  /**
   * The event's name.
   */
  name: string;

  /**
   * Its film second.
   */
  time: number;
}

const SHARED_CLOCK: number = 1e-9;
