import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../posture-curves/IPrepareHumanKnotTrajectoryTrajectory";
import type { PrepareHumanAdaptiveKnotsTolerance } from "../posture-curves/PrepareHumanAdaptiveKnotsTolerance";
import { prepareHumanAdaptiveKnots } from "../posture-curves/prepareHumanAdaptiveKnots";
import {
  prepareHumanPerformanceBones,
} from "./prepareHumanPerformanceBones";
import {
  prepareHumanPerformanceHand,
} from "./prepareHumanPerformanceHand";
import {
  readHumanPerformancePerson,
} from "./readHumanPerformancePerson";
import { beginHumanTether } from "../tethered-props/beginHumanTether";
import { collectHumanGrips } from "../prop-custody/collectHumanGrips";
import { indexHumanGripSources } from "../prop-custody/indexHumanGripSources";
import type { IHumanPersonGripSources } from "../prop-custody/IHumanPersonGripSources";
import {
  findHumanAnchor,
} from "../action-placement";
import { prepareHumanBearingDisplay } from "./prepareHumanBearingDisplay";
import { prepareHumanPropFrame } from "../object-grips/prepareHumanPropFrame";
import { prepareSelectFixedHumanCustody } from "../prop-custody/prepareSelectFixedHumanCustody";
import { prepareSelectHumanFlight } from "../prop-custody/prepareSelectHumanFlight";
import { settleHumanSegments } from "../limb-swivel/settleHumanSegments";
import { solveHumanHoldArrival } from "../human-contact-windows/solveHumanHoldArrival";
import { solveHumanPerformanceSoft } from "../soft-prop-boundary/solveHumanPerformanceSoft";
import { seat as humanPerformanceHoldSeat } from "../human-contact-windows/human-performance-hold/seat";
import { prepareSweep as humanPropFlightPrepareSweep } from "./human-prop-flight/prepareSweep";
import { preparePlaced as humanPerformanceHoldPreparePlaced } from "../human-contact-windows/human-performance-hold/preparePlaced";
import { solve as humanPerformanceHitsSolve } from "../human-hit-resolution/human-performance-hits/solve";

/**
 * Prepare a resolved performance, each stage once: each prop's articulation
 * writers; its grip, worn and mounted spans with the offset each keeps from its
 * start in film order; its flights; the offset each hand arrives at; and its
 * reader, which only selects a second's custody and transforms. Then the
 * actions, what each verifies on the display, and each hand span's hand
 * trajectory, which a held prop rides from then on. The soft props' lattices and
 * the hit record are read through those.
 *
 * A held prop follows the displayed hand where the placed pose is independent
 * of live frames. Other grips ride a prepared trajectory so their prop reads
 * cannot recurse through a posture.
 * Parameter self: The resolved performance, every action placed.
 * Returns: Every hit of the placed performance in time order.
 */
export function prepareHumanPerformance(
  self: IAutoMovieMotionHumanPerformanceState,
): readonly IAutoMovieInteractionEvent[] {
  for (const { tethered } of self.props)
    for (const tied of tethered)
      tied.start = beginHumanTether(self, tied.tether);
  // Every action is placed, so each carried prop's declarations are indexed
  // once before any grip is seated.
  const carried: ReadonlySet<string> = new Set(
    self.props.flatMap(({ prop }): string[] =>
      prop.fixed === true ? [] : [prop.subject],
    ),
  );
  const gripSources:
    | ReadonlyMap<string, readonly IHumanPersonGripSources[]>
    | undefined =
    carried.size === 0 ? undefined : indexHumanGripSources(self.people, carried);
  const seats: IGripSeats[] = [];
  const held: readonly IAutoMovieMotionHumanPerformanceState.IGrip[][] =
    self.props.map(
      (
        state: IAutoMovieMotionHumanPerformanceState.IPropState,
        index: number,
      ): IAutoMovieMotionHumanPerformanceState.IGrip[] => {
        const subject: string = state.prop.subject;
        const rebind: (() => void)[] = [];
        const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
          collectHumanGrips(self, subject, state.prop, rebind, gripSources);
        state.grips = grips;
        // Custody times stay fixed while the grip offsets and hands settle.
        if (state.prop.motion === undefined)
          state.custody = prepareSelectFixedHumanCustody(grips);
        const unseated: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
          grips.filter((grip) => grip.offset === undefined);
        if (unseated.length !== 0 || rebind.length !== 0)
          seats.push({ index, rebind, unseated });
        for (const grip of unseated) {
          // The remainder is seated as its incoming flight ends, in the
          // same sweep that publishes the flight before the next release.
          if (grip.caught !== undefined || grip.rebound !== undefined) break;
          grip.offset = humanPerformanceHoldSeat(self, subject, grips, grip);
        }
        return grips;
      },
    );
  const flown: readonly (readonly IAutoMovieMotionHumanPropFlight.IFlight[])[] =
    self.props.map(
      (
        state: IAutoMovieMotionHumanPerformanceState.IPropState,
      ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => {
        const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
          state.grips!;
        const seat: ((flight: IAutoMovieMotionHumanPropFlight.IFlight) => void) | undefined =
          prepareFlightGripSeats(self, state.prop.subject, grips);
        const flights: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
          humanPropFlightPrepareSweep(self, state, seat)();
        state.flights =
          (): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => flights;
        state.activeFlight = prepareSelectHumanFlight(flights, true);
        for (const grip of grips)
          if (grip.offset === undefined)
            grip.offset = humanPerformanceHoldSeat(self, state.prop.subject, grips, grip);
        return flights;
      },
    );
  for (const [i, { prop }] of self.props.entries())
    placeGripArrivals(self, prop.subject, held[i]!);
  const frames: ReturnType<typeof prepareHumanPropFrame>[] = [];
  for (const [i, state] of self.props.entries()) {
    const prepared: ReturnType<typeof prepareHumanPropFrame> =
      prepareHumanPropFrame(self, state, held[i]!, flown[i]!, state.custody);
    frames.push(prepared);
    state.frame = prepared.frame;
  }

  settleHumanSegments(self);
  for (const { rebind } of seats) for (const bind of rebind) bind();
  verify(self);
  const exact: readonly boolean[] = prepareHands(self, held);
  // Displaced grips and exact attachments seat against the final hand. The
  // provisional seats remain available while segment preparation reads props.
  const settled: readonly IGripSeats[] = seats.filter(
    ({ index, rebind }: IGripSeats): boolean =>
      exact[index] === true || rebind.length !== 0,
  );
  for (const { index, unseated } of settled) {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = self.props[index]!;
    const placed: ReturnType<typeof humanPerformanceHoldPreparePlaced> =
      humanPerformanceHoldPreparePlaced(self, state.prop.subject);
    state.frame = (t, own, path = []) => placed(t, own, path);
    for (const grip of unseated) grip.offset = undefined;
  }
  for (const { index, unseated } of settled) {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = self.props[index]!;
    const subject: string = state.prop.subject;
    const grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] = held[index]!;
    for (const grip of unseated)
      grip.offset = humanPerformanceHoldSeat(self, subject, grips, grip);
    placeGripArrivals(self, subject, grips);
    const prepared: ReturnType<typeof prepareHumanPropFrame> =
      prepareHumanPropFrame(self, state, grips, flown[index]!, state.custody);
    frames[index] = prepared;
    state.frame = prepared.frame;
  }
  for (const [i, state] of self.props.entries()) {
    const settle: (() => IAutoMovieMotionHumanPerformanceState.IPropFrame) | undefined =
      frames[i]!.settle;
    if (settle !== undefined) state.frame = settle();
  }
  const hits: readonly IAutoMovieInteractionEvent[] =
    humanPerformanceHitsSolve(self);
  for (const state of self.props)
    if (state.prop.soft !== undefined)
      state.soft = solveHumanPerformanceSoft(self, state);
  return hits;
}

/** Provisional grip seats and displacements that may need the settled hand. */
interface IGripSeats {
  index: number;
  rebind: readonly (() => void)[];
  unseated: readonly IAutoMovieMotionHumanPerformanceState.IGrip[];
}

/** Register the grips of one flight before preparing the next launch. */
function prepareFlightGripSeats(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): ((flight: IAutoMovieMotionHumanPropFlight.IFlight) => void) | undefined {
  const catching: Map<
    IAutoMovieMotionPropLaunch,
    IAutoMovieMotionHumanPerformanceState.IGrip[]
  > = new Map();
  for (const grip of grips) {
    const launch: IAutoMovieMotionPropLaunch | undefined =
      grip.caught?.launch ?? grip.rebound;
    if (launch === undefined || grip.offset !== undefined) continue;
    const pending: IAutoMovieMotionHumanPerformanceState.IGrip[] =
      catching.get(launch) ?? [];
    pending.push(grip);
    catching.set(launch, pending);
  }
  if (catching.size === 0) return undefined;
  return (flight: IAutoMovieMotionHumanPropFlight.IFlight): void => {
    let endpoint: IAutoMovieRigidTransform | undefined;
    for (const grip of catching.get(flight.published) ?? [])
      if (grip.start === flight.supersededAt) {
        endpoint ??= flight.frame(grip.start);
        grip.offset = humanPerformanceHoldSeat(self, subject, grips, grip, endpoint);
      }
  };
}

/** Place each exact set-down at the socket the receiving grip declares. */
function placeGripArrivals(
  self: IAutoMovieMotionHumanPerformanceState,
  prop: string,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): void {
  for (const grip of grips) {
    const arrives: IAutoMovieRigidTransform | undefined = solveHumanHoldArrival(
      {
        state: self,
        prop,
        grips,
        grip,
        time: grip.end,
        path: [],
      },
    );
    if (arrives !== undefined) grip.arrives = arrives;
  }
}

/**
 * Have each action verify its contacts with other performers on what is
 * displayed.
 */
function verify(self: IAutoMovieMotionHumanPerformanceState): void {
  for (const person of self.people) {
    const { subject } = person.performer;
    function prepareBones(
      requested?: readonly AutoMovieHumanoidBone[],
    ): (t: number) => IAutoMovieResolvedBones {
      return prepareHumanPerformanceBones(self, subject, requested);
    }
    for (const segment of [...person.segments, ...person.overlays]) {
      const { motion, entryTime, end } = segment;
      for (const track of motion.tracks)
        if (track.type === "posture")
          track.verifyDisplayed?.(prepareBones, { start: entryTime, end }, (window, anchor) =>
            translation(person, segment, window, anchor),
          );
    }
  }

  function translation(
    person: IAutoMovieMotionHumanSegment.IPerson,
    segment: IAutoMovieMotionHumanSegment,
    window: IAutoMovieMotionInterval,
    anchor?: string,
  ): IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined {
    if (anchor === undefined) return prepareHumanBearingDisplay(person, segment, window);
    const placed: ReturnType<typeof findHumanAnchor> = findHumanAnchor(
      self,
      anchor,
    );
    if (placed === undefined) return undefined;
    return prepareHumanBearingDisplay(
      readHumanPerformancePerson(self, placed.subject),
      placed,
      window,
    );
  }
}

/**
 * Lay each hand span's trajectory once and attach it to every grip that reads
 * it: a carry and its contact often declare the same hand interval. Each custody
 * instant inside the span, where another span of a prop it carries starts or
 * ends, is a knot of it.
 */
function prepareHands(
  self: IAutoMovieMotionHumanPerformanceState,
  held: readonly (readonly IAutoMovieMotionHumanPerformanceState.IGrip[])[],
): readonly boolean[] {
  const spans: IHandSpan[] = [];
  for (const [prop, grips] of held.entries())
    for (const grip of grips) {
      if (grip.bone !== undefined || grip.mount !== undefined) continue;
      const end: number = Math.min(grip.end, self.end);
      const span: IHandSpan | undefined = spans.find(
        (each: IHandSpan): boolean =>
          each.subject === grip.subject &&
          each.side === grip.side &&
          each.start === grip.start &&
          each.end === end,
      );
      if (span === undefined)
        spans.push({
          subject: grip.subject,
          side: grip.side,
          start: grip.start,
          end,
          grips: [grip],
          props: [prop],
        });
      else {
        span.grips.push(grip);
        if (span.props.at(-1) !== prop) span.props.push(prop);
      }
    }
  const exact: boolean[] = [];
  for (const span of spans) {
    const person: IAutoMovieMotionHumanSegment.IPerson =
      readHumanPerformancePerson(self, span.subject);
    const displayed: boolean = followsDisplayedHand(self, person, span);
    const hand: Hand = prepareHand(self, person, span, displayed);
    for (const grip of span.grips) grip.hand = hand;
    if (displayed) exact[span.props[0]!] = true;
  }
  return exact;
}

/**
 * Admit the prepared action's own dependency guarantee only where it owns
 * the complete placed pose and the hold is rigid. An overlay, layer, live
 * track or another hold can introduce an extra read. A grip extending into
 * a later action keeps the independent trajectory.
 */
function followsDisplayedHand(
  self: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  { side, start, end, grips, props }: IHandSpan,
): boolean {
  const segment: IAutoMovieMotionHumanSegment | undefined =
    person.entered?.(start);
  if (
    segment === undefined ||
    segment !== person.entered?.(end) ||
    segment.motion.inputs.length !== 0 ||
    segment.motion.tracks.some(
      (track) =>
        track.type === "posture" &&
        ((track.follows?.length ?? 0) !== 0 ||
          track.placed !== undefined ||
          track.preparePlaced !== undefined),
    ) ||
    person.overlays.length !== 0 ||
    person.layers.length !== 0 ||
    props.length !== 1 ||
    grips.some((grip) => grip.arrives !== undefined || grip.inHand !== undefined)
  )
    return false;
  const hand: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const subject: string = self.props[props[0]!]!.prop.subject;
  // The incoming hold this action took over has already stopped carrying the
  // hand. A riding hold can still influence the displayed pose after its end.
  if (
    person.holds.some(
      (hold) =>
        hold.source !== segment &&
        !(
          hold.side === side &&
          hold.prop === subject &&
          hold.takenBy === segment.entry &&
          hold.end <= start &&
          hold.riding !== true
        ),
    )
  )
    return false;
  const { offset, entryTime, motion }: IAutoMovieMotionHumanSegment = segment;
  return motion.contacts.some(
    ({ kind, part, support, start: from, end: to }): boolean =>
      kind === "grip" &&
      part === hand &&
      support.kind === "prop" &&
      support.subject === subject &&
      support.followDisplayedHand === true &&
      Math.max(entryTime, offset + from * motion.end) === start &&
      end <= offset + to * motion.end,
  );
}

/**
 * A hand span's hand trajectory: the holder's displayed grip socket frame over
 * the span.
 *
 * The frame is carried as three points a hand length apart: the socket, and the
 * socket moved along the frame's `+X` and `+Z` by the holder's hand length.
 * Their nine coordinates are knotted by AutoKnots (Vitenti et al. 2024,
 * arXiv:2412.13423; `prepareHumanAdaptiveKnots`) to the arm solver's own
 * millimetre. A read takes the socket and the frame the two axes span,
 * orthonormalized (Gram-Schmidt). Action and overlay boundaries separate
 * independently fitted trajectories, which meet at the same sampled frame with
 * zero fitted rates.
 */
function prepareHand(
  self: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  span: IHandSpan,
  displayed: boolean,
): Hand {
  // A hand that holds its prop from before the film is shown from the film's
  // first second.
  const start: number = Math.max(0, span.start);
  const { end, subject, side }: IHandSpan = span;
  const read: ReturnType<typeof prepareHumanPerformanceHand> =
    prepareHumanPerformanceHand(self, subject, side);
  if (end <= start) {
    const frame: IAutoMovieRigidTransform = read(start);
    return (): IAutoMovieRigidTransform => ({
      position: { ...frame.position },
      rotation: { ...frame.rotation },
    });
  }
  // MoveIt 5399d299, attached_body.cpp::computeTransform, composes the
  // fixed link-local pose with the actual parent link transform.
  if (displayed)
    return (t, carrierBones): IAutoMovieRigidTransform =>
      read(Math.min(end, Math.max(start, t)), carrierBones);
  const length: number = person.performer.body.measure.hand;
  const handoffs: readonly number[] = span.props
    .flatMap((prop: number) =>
      self.props[prop]!.grips!.flatMap(({ start: from, end: to }): number[] => [
        from,
        to,
      ]),
    )
    .filter((time: number): boolean => span.start < time && time < end)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        time !== all[i - 1],
    );
  // Position and two frame axes, with a Euclidean millimetre budget.
  function coordinates(t: number): readonly number[] {
    const frame: IAutoMovieRigidTransform = read(t);
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: length,
        y: 0,
        z: 0,
      }),
    );
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: 0,
        z: length,
      }),
    );
    return [
      frame.position.x,
      frame.position.y,
      frame.position.z,
      x.x,
      x.y,
      x.z,
      z.x,
      z.y,
      z.z,
    ];
  }
  const position: (t: number) => readonly number[] = prepareCoordinates(
    person,
    start,
    end,
    coordinates,
    handoffs,
  );
  return (t: number): IAutoMovieRigidTransform => {
    const v: readonly number[] = position(Math.min(end, Math.max(start, t)));
    const origin: IAutoMovieVector3 = { x: v[0]!, y: v[1]!, z: v[2]! };
    const xAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract({ x: v[3]!, y: v[4]!, z: v[5]! }, origin),
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      { x: v[6]!, y: v[7]!, z: v[8]! },
      origin,
    );
    const zAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        toward,
        AutoMovieEngineVector3.scale(
          xAxis,
          AutoMovieEngineVector3.dot(toward, xAxis),
        ),
      ),
    );
    return {
      position: origin,
      rotation: AutoMovieEngineMath.quaternionFromBasis(
        xAxis,
        AutoMovieEngineVector3.cross(zAxis, xAxis),
        zAxis,
      ),
    };
  };
}

/**
 * Fit a hand's coordinates over each action interval using only that interval's
 * frames.
 */
function prepareCoordinates(
  person: IAutoMovieMotionHumanSegment.IPerson,
  start: number,
  end: number,
  coordinates: (t: number) => readonly number[],
  handoffs: readonly number[],
): (t: number) => readonly number[] {
  // The norm of three coordinate errors of size e is at most sqrt(3)e.
  const tolerance: PrepareHumanAdaptiveKnotsTolerance = {
    kind: "absolute",
    absolute: HUMAN_ARM_TRAJECTORY_TOLERANCE / (1000 * Math.sqrt(3)),
  };
  const breaks: readonly number[] = [...person.segments, ...person.overlays]
    .flatMap((segment: IAutoMovieMotionHumanSegment): number[] => [
      segment.entryTime,
      segment.end,
    ])
    .filter((time: number): boolean => start < time && time < end)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        time !== all[i - 1],
    );
  if (breaks.length === 0) {
    const { trajectory } = prepareHumanAdaptiveKnots({
      start,
      end,
      evaluate: coordinates,
      tolerance,
      finest: FINEST,
      requiredTimes: handoffs,
    });
    return (t: number): readonly number[] => trajectory.position(t);
  }
  const times: readonly number[] = [start, ...breaks, end];
  const trajectories: IPrepareHumanKnotTrajectoryTrajectory[] = [];
  let opening: readonly number[] = coordinates(start);
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const intervalStart: number = times[i]!;
    const intervalEnd: number = times[i + 1]!;
    const first: readonly number[] = opening;
    const last: readonly number[] = coordinates(intervalEnd);
    trajectories.push(
      prepareHumanAdaptiveKnots({
        start: intervalStart,
        end: intervalEnd,
        evaluate: (t: number): readonly number[] =>
          t === intervalStart
            ? first
            : t === intervalEnd
              ? last
              : coordinates(t),
        tolerance,
        finest: FINEST,
        requiredTimes: handoffs,
      }).trajectory,
    );
    opening = last;
  }
  const timeAt = (index: number): number => breaks[index]!;
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(breaks.length, timeAt);
  return (t: number): readonly number[] =>
    trajectories[after(t)]!.position(t);
}

type Hand = NonNullable<IAutoMovieMotionHumanPerformanceState.IGrip["hand"]>;

/**
 * A span of one hand, with the grips that read it.
 */
interface IHandSpan {
  /** The holder. */
  subject: string;

  /** The hand. */
  side: "left" | "right";

  /** The film second it starts. */
  start: number;

  /** The film second it ends, within the film. */
  end: number;

  /** Its grips. */
  grips: IAutoMovieMotionHumanPerformanceState.IGrip[];

  /** The unique prop indices whose occurrences share the span. */
  props: number[];
}

/**
 * The narrowest knot spacing a hand trajectory refines to, seconds: half a
 * frame at 60 frames a second. A solved arm that flips branch for an instant
 * gives the hand a millimetre jump no trajectory meets, and AutoKnots would
 * halve around it down to binary64's resolution of the second, one arm solve
 * per knot; the minimum-jerk spline through those crowded knots then rings by
 * tenths of a metre beside them. Bounded here, a span refines no finer than a
 * frame resolves, and a span that converges coarser keeps every knot it had.
 */
const FINEST: number = 1 / 120;
