import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  prepareHumanPropGripOffset,
} from "../../internal/object-grips/prepareHumanPropGripOffset";
import { prepareHumanPropGripFit } from "../../internal/object-grips/prepareHumanPropGripFit";
import { bindHumanGripFrame } from "../../internal/object-grips/bindHumanGripFrame";
import { bindHumanWornGripFrame } from "../../internal/object-grips/bindHumanWornGripFrame";
import { placeHumanHeldProp } from "../../internal/object-grips/placeHumanHeldProp";
import type { IHumanCustody } from "../prop-custody/IHumanCustody";
import type { IHumanHoldCarrier } from "../assisted-transitions/IHumanHoldCarrier";
import { continuesHumanDrive } from "../object-articulation/continuesHumanDrive";
import {
  findHumanPerson,
} from "../../internal/action-placement";
import { prepareGuideHumanSharedCarry } from "../assisted-transitions/prepareGuideHumanSharedCarry";
import { prepareHumanHoldCarrier } from "../assisted-transitions/prepareHumanHoldCarrier";
import { prepareMoveHumanHold } from "../human-contact-windows/prepareMoveHumanHold";
import { prepareRefuseHumanMountCycle } from "../rider-placement/prepareRefuseHumanMountCycle";
import { prepareSelectFixedHumanCustody } from "../prop-custody/prepareSelectFixedHumanCustody";
import { prepareSelectHumanFlight } from "../prop-custody/prepareSelectHumanFlight";
import { seatHumanDrivenGrip } from "../object-articulation/seatHumanDrivenGrip";

/*
 * A prop's world frame in stages, once every action is placed.
 *
 * The film fixes its grips with the offset each keeps and arrives at, its
 * flights and its shared carries (`prepareHumanPerformance`). Each grip fixes
 * its carrier and its offset, and each flight its reader. An active root path
 * is independent of the hands on its handles. After its cut or stop, it leaves
 * the prop at that endpoint until a later holder, flight or shared path takes
 * over.
 * Parameter self: The performance, every action placed.
 * Parameter state: The prop, its grips solved.
 * Parameter grips: Its grips in film order.
 * Parameter flights: Its flights in film order.
 * Parameter readCustody: The selector already prepared for those grips, if any.
 * Returns: The placement reader and, for retained drives, its final stage.
 */
export function prepareHumanPropFrame(
  self: IAutoMovieMotionHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[],
  readCustody?: ReturnType<typeof prepareSelectFixedHumanCustody>,
): IPreparedPropFrame {
  const { prop, sharedCarry, driven } = state;
  const subject: string = prop.subject;
  if (prop.motion !== undefined) {
    const motion: (t: number) => IAutoMovieRigidTransform = prop.motion;
    return { frame: (t: number): IAutoMovieRigidTransform => motion(t) };
  }
  const holds: readonly IHold[] = grips.map(
    (grip: IAutoMovieMotionHumanPerformanceState.IGrip): IHold =>
      prepareHold(self, grip),
  );
  const custody: ReturnType<typeof prepareSelectFixedHumanCustody> =
    readCustody ?? prepareSelectFixedHumanCustody(grips);
  const pairedReleaseEnds: Set<number> = new Set();
  const paired: readonly (readonly (Place | undefined)[])[] = grips.map(
    (first, i): readonly (Place | undefined)[] => {
      const candidates: (Place | undefined)[] = [];
      if (first.bone !== undefined || first.mount !== undefined)
        return candidates;
      for (let j: number = i + 1; j < grips.length; ++j) {
        const next: IAutoMovieMotionHumanPerformanceState.IGrip = grips[j]!;
        if (!(next.start - first.start <= 1e-6) || next.start > first.end)
          break;
        if (
          next.bone === undefined &&
          next.mount === undefined &&
          next.subject === first.subject &&
          next.side !== first.side
        ) {
          candidates.push(preparePair(holds[i]!, holds[j]!));
          if (first.end === next.end) pairedReleaseEnds.add(first.end);
        } else candidates.push(undefined);
      }
      return candidates;
    },
  );
  function pair({ places }: IHumanCustody): Place | undefined {
    return paired[places.active]?.[places.steady - places.active - 1];
  }

  // Where each grip leaves the prop once it releases it. The same fitted pose
  // is frozen when a simultaneous two-hand grip ends, rather than changing to
  // one hand's implied pose at the release.
  const releasePairs: Map<number, Place> = new Map();
  for (const end of pairedReleaseEnds) {
    const ending: IHumanCustody = custody(end, false);
    if (ending.active?.end !== end || ending.steady?.end !== end) continue;
    const place: Place | undefined = pair(ending);
    if (place !== undefined) releasePairs.set(end, place);
  }
  const releases: readonly IStage[] = grips.map(
    ({ end, bone, mount }, i): IStage => ({
      place:
        (bone === undefined && mount === undefined
          ? releasePairs.get(end)
          : undefined) ?? holds[i]!.place,
      carried: false,
      end,
    }),
  );

  // The hands a custody places the prop on; none where it rests in its
  // declared frame. Taken in both of the performer's hands at once, it is one
  // rigid thing between the two fists; a hand closing on it later only
  // steadies it.
  function placed(has: IHumanCustody): IStage | undefined {
    const { active, places } = has;
    return active === undefined
      ? releases[places.released]
      : {
          place: pair(has) ?? holds[places.active]!.place,
          carried: true,
          end: Infinity,
        };
  }

  const refuse: ReturnType<typeof prepareRefuseHumanMountCycle> =
    prepareRefuseHumanMountCycle(subject);
  const guided: ReturnType<typeof prepareGuideHumanSharedCarry> =
    prepareGuideHumanSharedCarry(sharedCarry);
  // The seconds a flight ends at.
  const ends: readonly number[] = flights
    .flatMap(
      ({ supersededAt }: IAutoMovieMotionHumanPropFlight.IFlight): number[] =>
        supersededAt === undefined ? [] : [supersededAt],
    )
    .sort((a: number, b: number): number => a - b);
  const ending: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      ends.length,
      (i: number): number => ends[i]!,
    );
  const flying: ReturnType<typeof prepareSelectHumanFlight<IFlown>> =
    state.activeFlight ?? prepareSelectHumanFlight<IFlown>(flights);
  function seated(
    drive: Drive,
    index: number,
    path: readonly Visit[],
  ): IHold {
    const hand: Place = holds[index]!.hand;
    const endpoint: IAutoMovieRigidTransform = hand(
      drive.end,
      undefined,
      path,
      false,
    );
    return prepareHoldOffset(
      seatHumanDrivenGrip(grips[index]!, drive, endpoint),
      hand,
    );
  }

  // During placement the writer and the hand can both still change.
  function provisional(
    drive: Drive,
    index: number,
    steady: number,
    path: readonly Visit[],
  ): Place {
    const first: IHold = seated(drive, index, path);
    return steady === -1
      ? first.place
      : preparePair(first, seated(drive, steady, path));
  }

  const frame: Frame = prepareRead(provisional);
  if (
    driven === undefined ||
    !grips.some((grip): boolean => grip.retained === true)
  )
    return { frame };
  return {
    frame,
    settle(): Frame {
      const spans: readonly Drive[] = driven.spans();
      if (spans.length === 0) return frame;
      const continued: Map<Drive, Retained> = new Map();
      for (const [k, drive] of spans.entries()) {
        // A path that meets the next writer has no interval of custody.
        if (drive.end === spans[k + 1]?.start) continue;
        const kept: readonly (IHold | undefined)[] = grips.map(
          (grip, index): IHold | undefined =>
            continuesHumanDrive(grip, drive)
              ? seated(drive, index, [])
              : undefined,
        );
        const pairs: readonly (readonly (Place | undefined)[])[] = paired.map(
          (row, index): readonly (Place | undefined)[] => {
            const first: IHold | undefined = kept[index];
            if (first === undefined) return [];
            return row.map((place, offset): Place | undefined => {
              const second: IHold | undefined = kept[index + offset + 1];
              return place === undefined || second === undefined
                ? undefined
                : preparePair(first, second);
            });
          },
        );
        continued.set(
          drive,
          (index, steady): Place =>
            (steady === -1 ? undefined : pairs[index]?.[steady - index - 1]) ??
            kept[index]!.place,
        );
      }
      return prepareRead((drive, index, steady): Place =>
        continued.get(drive)!(index, steady),
      );
    },
  };

  function afterDrive(
    continued: Continued,
    drive: Drive,
    has: IHumanCustody,
    grip: Grip,
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly Visit[],
    carrierBones: CarrierBones | undefined,
  ): IAutoMovieRigidTransform {
    const active: boolean = has.active !== undefined;
    const time: number = Math.min(t, grip.end);
    const index: number = active ? has.places.active : has.places.released;
    const ending: IHumanCustody = active ? has : custody(time, false);
    const steady: Grip | undefined = ending.steady;
    const second: number =
      steady !== undefined &&
      ending.active === grip &&
      (active || steady.end === time) &&
      pair(ending) !== undefined &&
      continuesHumanDrive(steady, drive)
        ? ending.places.steady
        : -1;
    return continued(drive, index, second, path)(
      time,
      own,
      path,
      active,
      carrierBones,
    );
  }

  function prepareRead(continued: Continued): Frame {
    return (
      t: number,
      own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
      path: readonly Visit[] = [],
      carrierBones?: CarrierBones,
    ): IAutoMovieRigidTransform => {
      refuse(t, path);
      const drive: Drive | undefined = driven?.at(t);
      if (drive !== undefined && t < drive.end) return drive.frame(t);
      // A socket closing exactly at the second takes the prop only for a supplied
      // pose used for aiming, a hand only from the flight it ends there.
      const has: IHumanCustody = custody(
        t,
        own !== undefined,
        ends[ending(t)] === t,
      );

      // A launch after the latest grip's start sets the prop flying, and it
      // flies until a later grip takes it (a grip, then a worn bone,
      // then a flight or its rest).
      const settled: number = drive?.end ?? -Infinity;
      const flight: IFlown | undefined = flying(
        t,
        Math.max(settled, has.since),
      );
      if (flight !== undefined) return flight.frame(t);
      const episode:
        | IAutoMovieMotionHumanSharedCarry.IPreparedEpisode
        | undefined = guided(t, has);
      if (episode !== undefined && episode.start >= settled)
        return episode.frame(t);
      const grip: Grip | undefined = has.active ?? has.released;
      const visited: readonly Visit[] = [...path, { subject, time: t }];
      if (drive !== undefined && (grip === undefined || grip.start < settled)) {
        if (
          grip === undefined ||
          t === settled ||
          !continuesHumanDrive(grip, drive)
        )
          return drive.frame(settled);
        return afterDrive(
          continued,
          drive,
          has,
          grip,
          t,
          own,
          visited,
          carrierBones,
        );
      }
      const at: IStage | undefined = placed(has);
      return at === undefined
        ? prop.frame
        : at.place(Math.min(t, at.end), own, visited, at.carried, carrierBones);
    };
  }
}

/*
 * One grip's hand and offset at a second of its span.
 */
function prepareHold(
  self: IAutoMovieMotionHumanPerformanceState,
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
): IHold {
  const carrier: IHumanHoldCarrier = prepareHumanHoldCarrier(self, grip);
  const subject: string = grip.subject;
  const body: IAutoMovieMotionHumanBody | undefined =
    grip.mount === undefined && grip.bone === undefined
      ? findHumanPerson(self, subject)?.performer.body
      : undefined;
  const read: ReturnType<typeof bindHumanGripFrame> | undefined =
    grip.mount !== undefined
      ? undefined
      : grip.bone !== undefined
        ? bindHumanWornGripFrame(grip.bone)
        : body === undefined
          ? undefined
          : bindHumanGripFrame(body, grip);
  const hand: Place = (t, own, path, carried, carrierBones) =>
    carried && read !== undefined && subject === own?.subject
      ? read.frame(own.bones(read.index))
      : carrier(t, own, path, carried ? carrierBones : undefined);
  return prepareHoldOffset(grip, hand);
}

/** Bind the offset to a carrier that is already prepared. */
function prepareHoldOffset(grip: Grip, hand: Place): IHold {
  const kept: IAutoMovieRigidTransform = grip.offset!;
  const fixed: boolean = grip.inHand === undefined && grip.arrives === undefined;
  const moved: ReturnType<typeof prepareMoveHumanHold> = prepareMoveHumanHold(
    grip,
    kept,
    grip.arrives,
  );
  return {
    hand,
    contact: prepareHumanPropGripOffset<[t: number]>(
      fixed ? kept : (shown, t): IAutoMovieRigidTransform => moved(t, shown),
    ),
    place: (t, own, path, carried, carrierBones): IAutoMovieRigidTransform => {
      const shown: IAutoMovieRigidTransform = hand(
        t,
        own,
        path,
        carried,
        carrierBones,
      );
      return placeHumanHeldProp(shown, moved(t, shown));
    },
  };
}

/** Fit simultaneous grips using the offsets bound to their occurrences. */
function preparePair(a: IHold, b: IHold): Place {
  const fit: ReturnType<typeof prepareHumanPropGripFit<[t: number]>> =
    prepareHumanPropGripFit(a.contact, b.contact);
  return (t, own, path, carried, carrierBones): IAutoMovieRigidTransform =>
    fit(
      a.hand(t, own, path, carried, carrierBones),
      b.hand(t, own, path, carried, carrierBones),
      t,
    );
}

type CarrierBones = IAutoMovieMotionHumanPerformanceState.ICarrierBones;

type Place = (
  t: number,
  own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
  path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  carried: boolean,
  carrierBones?: CarrierBones,
) => IAutoMovieRigidTransform;

type Visit = IAutoMovieMotionHumanPerformanceState.IMountVisit;
type Frame = IAutoMovieMotionHumanPerformanceState.IPropFrame;
type Drive = IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan;
type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;

type Retained = (index: number, steady: number) => Place;

type Continued = (
  drive: Drive,
  index: number,
  steady: number,
  path: readonly Visit[],
) => Place;

/** The placement frame and the retained grips' stage after hands settle. */
interface IPreparedPropFrame {
  frame: Frame;
  settle?: () => Frame;
}

/** One prepared grip occurrence. */
interface IHold {
  hand: Place;
  contact: ReturnType<typeof prepareHumanPropGripOffset<[t: number]>>;
  place: Place;
}

/*
 * One flight, read at a film second.
 */
interface IFlown extends Pick<
  IAutoMovieMotionHumanPropFlight.IFlight,
  "launch" | "supersededAt"
> {
  /*
   * The prop's frame.
   */
  frame: (t: number) => IAutoMovieRigidTransform;
}

/*
 * The hands a custody places the prop on.
 */
interface IStage {
  place: Place;

  /*
   * Whether a grip still holds it.
   */
  carried: boolean;

  /*
   * The last second its grip places it at.
   */
  end: number;
}
