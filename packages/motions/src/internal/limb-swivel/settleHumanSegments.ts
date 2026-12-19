import {
  AutoMovieCoreHingedArmSwivel,
  AutoMovieCoreKeyframeSearch,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePreparationHost,
  IAutoMovieResult,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { fitHumanSegment } from "../action-placement/fitHumanSegment";
import { prepareFindEnteredHumanSegment } from "../action-placement/prepareFindEnteredHumanSegment";
import { prepareHumanTransition } from "../action-placement/prepareHumanTransition";
import { previewHumanMotion } from "../action-placement/previewHumanMotion";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { HUMAN_ARM_PLANNED_LEAST } from "../arm-pose-planning/HUMAN_ARM_PLANNED_LEAST";
import type { IHumanFramePerson } from "../frame-composition/IHumanFramePerson";
import { composeHumanPerson } from "../frame-composition/composeHumanPerson";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { overlays as carryHumanHoldsOverlays } from "../human-contact-windows/carry-human-holds/overlays";
import { carryHumanHolds } from "../human-contact-windows/carryHumanHolds";
import { prepareHumanCarry } from "../human-contact-windows/prepareHumanCarry";
import { haltHumanMotion } from "../human-hit-resolution/haltHumanMotion";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/isHumanMotionAbort";
import { recordHumanMotionFinding } from "../human-refusal-diagnostics/recordHumanMotionFinding";
import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import { clearHumanDrivenProps } from "../object-articulation/clearHumanDrivenProps";
import { placeHumanDrivenProps } from "../object-articulation/placeHumanDrivenProps";
import { CARRIED_BAKED } from "../part-composition/compose-human-segment/CARRIED_BAKED";
import type { IBakedCarry } from "../part-composition/compose-human-segment/IBakedCarry";
import type { IBakedCarryArm } from "../part-composition/compose-human-segment/IBakedCarryArm";
import type { ICarryStage } from "../part-composition/compose-human-segment/ICarryStage";
import type { IContactAnchors } from "../part-composition/compose-human-segment/IContactAnchors";
import { prepareComposeHumanSegment } from "../part-composition/prepareComposeHumanSegment";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { ITrajectoryHumanElbowPathTrajectory } from "../walk-tempo/ITrajectoryHumanElbowPathTrajectory";
import type { TrajectoryHumanElbowPathLimb } from "../walk-tempo/TrajectoryHumanElbowPathLimb";
import { prepareTrajectoryHumanElbowPathSeed } from "../walk-tempo/prepareTrajectoryHumanElbowPathSeed";
import { trajectoryHumanElbowPathLaid } from "../walk-tempo/trajectoryHumanElbowPathLaid";
import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "./ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { TrajectoryLimbSwivelKnotsRates } from "./TrajectoryLimbSwivelKnotsRates";
import {
  prepareTrajectoryLimbSwivelKnotsBetween,
} from "./prepareTrajectoryLimbSwivelKnotsBetween";
import {
  prepareTrajectoryLimbSwivelKnotsRates as trajectoryLimbSwivelKnotsRates,
} from "./prepareTrajectoryLimbSwivelKnotsRates";

/**
 * Solve every placed action once more and its limb fits once, on the action as
 * it is placed and composed: its motion is prepared again on the placed film,
 * told the contacts that stopped it. An action that reads another person is
 * solved after the action it reads, found by the reads themselves
 * (`IPerson.ready`); two that read each other read the first one's motion as it
 * was placed, without its fits. Seed these reads in film order, with the
 * schedule's walk order breaking ties, so a cycle's first action does not
 * depend on the cast array.
 */
export function settleHumanSegments(
  self: Pick<IHumanPerformanceState, "people" | "props" | "strikes" | "index" | "diagnostics">,
): void {
  const people: typeof self.people = self.people;
  // The contact sweep is complete. Keep its order without scanning unrelated
  // contacts every time a placed action settles.
  let strikes: Map<IAutoMovieMotionHumanSegment, Strike[]> | undefined;
  for (const strike of self.strikes) {
    const byAction: Map<IAutoMovieMotionHumanSegment, Strike[]> = strikes ??=
      new Map();
    const own: Strike[] | undefined = byAction.get(strike.segment);
    if (own === undefined) byAction.set(strike.segment, [strike]);
    else own.push(strike);
  }
  const observe = (globalThis as IAutoMoviePreparationHost).__automovieMotionPhase;
  const placed: IPlacedAction[] = [];
  let active: boolean = true;
  for (const person of people) {
    const changed: boolean[] = [];
    const segments: IAutoMovieMotionHumanSegment[] = person.segments;
    let noStops: boolean = true;
    let ordered: boolean = true;
    let through: number = -1;
    // Reserve the entire predecessor chain before calling any writer. A
    // nested demand can extend it, but cannot enter a reserved writer twice.
    function ensure(index: number): void {
      if (index <= through) return;
      const first: number = through + 1;
      through = index;
      for (let i: number = first; i <= index; ++i) {
        const finish = observe?.(
          "settlement",
          person.performer.subject,
          segments[i]!.name,
        );
        try {
          solve(self, person, changed, noStops, i, strikes);
        } finally {
          finish?.();
        }
      }
    }
    for (const segment of segments) {
      if (segment.stops.length !== 0) noStops = false;
      if (
        segment.index > 0 &&
        segment.entryTime < segments[segment.index -
        1]!.entryTime
      )
        ordered = false;
      placed.push({ segment, ensure });
    }
    const entered: (t: number) => IAutoMovieMotionHumanSegment | undefined =
      person.entered ?? prepareFindEnteredHumanSegment(segments);
    function ready(t: number): void {
      // A live partner can ask for the same interval at every trajectory
      // probe. Only settlement readiness is shared. Pose reads stay live.
      if (!active || through + 1 === segments.length) return;
      if (ordered && t < segments[through + 1]!.entryTime) return;
      const shown: IAutoMovieMotionHumanSegment | undefined = entered(t);
      if (shown !== undefined) ensure(shown.index);
    }
    const framed: IHumanFramePerson = person;
    framed.settlement = { ready, selector: entered, ensure };
    person.ready = ready;
  }
  let released: number = 0;
  try {
    placed.sort(
      (a: IPlacedAction, b: IPlacedAction): number =>
        a.segment.entryTime - b.segment.entryTime ||
        a.segment.entry - b.segment.entry,
    );
    for (const action of placed) action.ensure(action.segment.index);
    for (const person of people) {
      release(person);
      ++released;
      if (person.holds.length !== 0 || person.overlays.length !== 0)
        composeHumanPerson(person);
    }
  } finally {
    // A failed writer can leave unsolved successors. A retained callback
    // from this pass must never start them against a later placement.
    active = false;
    for (; released < people.length; ++released) {
      release(people[released]!);
    }
  }
  for (const state of self.props) {
    const result: IAutoMovieResult<null, IAutoMovieMotionError> | undefined = state.driven?.settle();
    for (const warning of result?.warnings ??
      [])
      recordHumanMotionFinding(self, warning);
    if (result?.success === false)
      for (const finding of result.errors)
        recordHumanMotionFinding(self, finding);
  }
}

/** End the pass's hold on a person: its reader and its settlement. */
function release(person: IAutoMovieMotionHumanSegment.IPerson): void {
  const framed: IHumanFramePerson = person;
  framed.settlement = undefined;
  person.ready = undefined;
}

/** A scheduled action and the preparation state shared with its predecessors. */
interface IPlacedAction {
  segment: IAutoMovieMotionHumanSegment;
  ensure: (index: number) => void;
}

/**
 * Solve an action after those before it, unless it is solved or being solved:
 * its motion and its fits, those of the actions laid over its span, the course
 * its carried arms are placed at, the transition into it from what its source
 * now shows, and the holds it leaves. The transition is read on the action
 * composed without it, carries and overlays included.
 */
function solve(
  self: Pick<IHumanPerformanceState, "props" | "index" | "diagnostics">,
  person: IAutoMovieMotionHumanSegment.IPerson,
  changed: boolean[],
  noStops: boolean,
  index: number,
  strikes: ReadonlyMap<IAutoMovieMotionHumanSegment, readonly Strike[]> | undefined,
): void {
  const segment: IAutoMovieMotionHumanSegment = person.segments[index]!;
  let placedInstance: number | undefined;
  const end: number = person.segments[index + 1]?.entryTime ?? Infinity;
  const beforeMotion: IAutoMovieMotionHumanPrepared = segment.motion;
  const beforeAttempted: boolean | undefined = segment.attempted;
  segment.motion = prepareWriter(segment);
  let overlayChanged: boolean = false;
  let hasOverlayDependency: boolean = false;
  for (const overlay of person.overlays)
    if (overlay.entryTime < end && overlay.end > segment.entryTime) {
      if (overlay.entryTime >= segment.entryTime) {
        const beforeOverlay: IAutoMovieMotionHumanPrepared = overlay.motion;
        overlay.motion = prepareWriter(overlay);
        if (overlay.motion !== beforeOverlay) overlayChanged = true;
      }
      if (
        overlay.motion.inputs.length !== 0 ||
        overlay.motion.tracks.some(
          (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
            track.type === "posture" && track.preparePlaced !== undefined,
        )
      )
        hasOverlayDependency = true;
    }
  const hasPreparePlaced: boolean = segment.motion.tracks.some(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "posture" && track.preparePlaced !== undefined,
  );
  const transitionSourceUnchanged: boolean =
    segment.transition === undefined ||
    segment.transition.kind === "redirect" ||
    segment.transition.duration === 0 ||
    (segment.transition.source.index < index &&
      changed[segment.transition.source.index] !== true);
  if (
    segment.motion === beforeMotion &&
    segment.attempted === beforeAttempted &&
    !overlayChanged &&
    !hasOverlayDependency &&
    noStops &&
    person.holds.length === 0 &&
    segment.motion.inputs.length === 0 &&
    !hasPreparePlaced &&
    transitionSourceUnchanged &&
    segment.composed !== undefined
  ) {
    changed[index] = false;
    return;
  }
  changed[index] = true;
  // The person and the action as placed are prepared once. New anchors or a
  // new transition re-run only the last stage, and an installed placement only
  // the stages from its tracks on (`prepareComposeHumanSegment`, after
  // Blender's `deg_graph_flush_updates`).
  const compose: ReturnType<typeof prepareComposeHumanSegment> =
    prepareComposeHumanSegment(person, segment);
  const shown: ReturnType<typeof compose> = compose(segment.motion.tracks);
  segment.composed = shown(segment.transition, segment.anchors);
  let refused: boolean = false;
  placeAnchors();
  if (segment.anchors !== undefined)
    segment.composed = shown(segment.transition, segment.anchors);
  // A redirect or zero-duration blend has no solved offset to replace.
  if (
    segment.transition !== undefined &&
    segment.transition.kind !== "redirect" &&
    segment.transition.duration !== 0
  ) {
    const { source, kind, duration } = segment.transition;
    try {
      segment.transition = prepareHumanTransition(
        person,
        source,
        segment,
        { kind, blend: duration },
      );
      segment.composed = shown(segment.transition, segment.anchors);
    } catch (error) {
      if (!(isHumanMotionAbort(error))) throw error;
      recordHumanRefusal(self, error);
      refused = true;
    }
  }
  const motion: IAutoMovieMotionHumanPrepared = segment.motion;
  let installed: IAutoMovieMotionHumanPreparedTrack[] | undefined;
  if (hasPreparePlaced) {
    for (let i: number = 0; i < motion.tracks.length; ++i) {
      const track: IAutoMovieMotionHumanPreparedTrack = motion.tracks[i]!;
      if (track.type !== "posture" || track.preparePlaced === undefined)
        continue;
      const result: ReturnType<typeof track.preparePlaced> = track.preparePlaced(
        person,
        segment,
      );
      for (const warning of result.warnings ?? []) record(warning);
      if (!result.success) {
        for (const error of result.errors) record(error);
        refused = true;
        continue;
      }
      const placement: typeof result.value = result.value;
      if (placement === undefined) continue;
      installed ??= motion.tracks.slice();
      if (placement.read === undefined)
        installed[i] = { ...track, placed: placement.placed };
      else {
        const { prepareRead: _prepareRead, ...complete }: typeof track = track;
        installed[i] =
          { ...complete, read: placement.read, placed: placement.placed };
      }
    }
  }
  if (installed !== undefined) {
    segment.motion = { ...motion, tracks: installed };
    segment.composed = compose(installed)(segment.transition, segment.anchors);
  }
  if (person.holds.length !== 0 && carryHumanHoldsOverlays(person, segment)) {
    segment.anchors = undefined;
    placeAnchors();
  }
  function placeAnchors(): void {
    try {
      const settled: ReturnType<typeof anchored> = anchored(person, segment);
      segment.anchors = settled?.value ?? undefined;
      if (settled === undefined) return;
      for (const warning of settled.warnings ?? []) record(warning);
      if (!settled.success) {
        for (const error of settled.errors) record(error);
        refused = true;
      }
    } catch (error: unknown) {
      if (!isHumanMotionAbort(error) || error.structural) throw error;
      recordHumanRefusal(self, error);
      segment.anchors = undefined;
      refused = true;
    }
  }
  function record(
    finding: IAutoMovieMotionError,
    action: IAutoMovieMotionHumanSegment = segment,
  ): void {
    const instance: number = action === segment
      ? (placedInstance ??= occurrence(segment))
      : occurrence(action);
    const performer: string = person.performer.subject;
    recordHumanMotionFinding(self, {
      ...finding,
      performer,
      act: action.name,
      instance,
      location: {
        ...finding.location,
        subject: performer,
        act: action.name,
        instance,
      },
    });
  }
  if (refused) {
    const previous: typeof segment.motion.tracks = segment.motion.tracks;
    segment.attempted = true;
    segment.motion = previewHumanMotion(segment.motion);
    clearHumanDrivenProps(self, segment, previous);
    segment.composed = prepareComposeHumanSegment(person, segment)(segment.motion.tracks)(
      segment.transition, segment.anchors,
    );
  }
  if (person.holds.length !== 0)
    person.holds = carryHumanHolds(person, segment);

  function occurrence(action: IAutoMovieMotionHumanSegment): number {
    let instance: number = 1;
    for (const earlier of person.segments)
      if (earlier.entry < action.entry && earlier.id === action.id) ++instance;
    for (const earlier of person.overlays)
      if (earlier.entry < action.entry && earlier.id === action.id) ++instance;
    return instance;
  }

  function prepareWriter(
    action: IAutoMovieMotionHumanSegment,
  ): IAutoMovieMotionHumanPrepared {
    const previousMotion: IAutoMovieMotionHumanPrepared = action.motion;
    let previousTracks: readonly IAutoMovieMotionHumanPreparedTrack[] = previousMotion.tracks;
    try {
      const previous: readonly IAutoMovieMotionHumanPreparedTrack[] = previousTracks;
      // Prop writers read the provisional motion before the limb fit reads the props.
      const prepared: ReturnType<typeof prepareAgain> = prepareAgain(
        action,
        strikes?.get(action),
      );
      for (const warning of prepared.warnings ??
        [])
        recordHumanMotionFinding(self, warning);
      action.motion = prepared.value;
      previousTracks = action.motion.tracks;
      if (!prepared.success) {
        action.attempted = true;
        for (const error of prepared.errors)
          recordHumanMotionFinding(self, error);
      }
      // A removed prop track still owns a span to clear. With neither an old
      // nor a new writer, placement cannot produce a span or a diagnostic.
      let writesProps: boolean = false;
      let hasGoals: boolean = false;
      for (const track of previousTracks) {
        if (track.type === "prop") writesProps = true;
        if (track.type === "goals") hasGoals = true;
      }
      if (writesProps || (previous !== previousTracks &&
          previous.some((track: IAutoMovieMotionHumanPreparedTrack): boolean => track.type === "prop"))) {
        const placement: ReturnType<typeof placeHumanDrivenProps> = placeHumanDrivenProps(
          self,
          action,
          previous,
        );
        for (const warning of placement.warnings ??
          [])
          recordHumanMotionFinding(self, warning);
        if (!placement.success) {
          for (const finding of placement.errors)
            recordHumanMotionFinding(self, finding);
          action.attempted = true;
          action.motion = previewHumanMotion(action.motion);
          clearHumanDrivenProps(self, action, previous);
          return action.motion;
        }
      } else if (!hasGoals) return action.motion;
      const fitted: ReturnType<typeof fitHumanSegment> = fitHumanSegment(
        person,
        action,
      );
      for (const warning of fitted.warnings ?? []) record(warning, action);
      if (fitted.success) return fitted.value;
      for (const finding of fitted.errors) record(finding, action);
      action.attempted = true;
      action.motion = previewHumanMotion(fitted.value);
      clearHumanDrivenProps(self, action, [
        ...previousMotion.tracks,
        ...previousTracks,
      ]);
      return action.motion;
    } catch (error) {
      if (!(isHumanMotionAbort(error))) throw error;
      const instance: number = occurrence(action);
      recordHumanRefusal(
        self,
        error.locate({
          performer: person.performer.subject,
          act: action.name,
          instance,
        }),
      );
      action.attempted = true;
      action.motion = previewHumanMotion(action.motion);
      clearHumanDrivenProps(self, action, [
        ...previousMotion.tracks,
        ...previousTracks,
      ]);
      return action.motion;
    }
  }
}

type Strike = IAutoMovieMotionHumanPerformanceState.IStrike;

/**
 * An action's motion prepared again on the placed film, told the contacts that
 * stopped it where it takes its stops itself.
 */
function prepareAgain(
  segment: IAutoMovieMotionHumanSegment,
  strikes: readonly Strike[] | undefined,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError> {
  if (segment.prepare === undefined)
    return { success: true, value: segment.motion };
  const contacts: readonly IAutoMovieMotionWeaponContact[] =
    strikes?.map(
      ({
        weapon,
        against,
        time: seconds,
      }: Strike): IAutoMovieMotionWeaponContact => ({
        weapon: weapon.id,
        against,
        time: seconds,
      }),
    ) ?? [];
  const prepared: ReturnType<typeof segment.prepare> = segment.prepare(
    contacts,
  );
  return contacts.length === 0 || !prepared.success || segment.attempted === true
    ? prepared
    : {
        ...prepared,
        value: haltHumanMotion(prepared.value, contacts) ?? prepared.value,
      };
}

/**
 * The course of an action's carried arms: each fit's swivel and branch on a
 * fixed grid of its clock, `1 / HUMAN_ARM_PLANNED_LEAST` seconds apart, chained
 * from its start. Every anchor is one read of the action with its overlays that
 * continues the one before it; where an arm's admitted arc vanishes between two
 * of them while another elbow path takes the hand's turn, its change of path is
 * planned and the stretch's anchors take the planned arm. None for an action
 * that carries nothing.
 */
function anchored(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieResult<NonNullable<IAutoMovieMotionHumanSegment["anchors"]>, IAutoMovieMotionError, IAutoMovieMotionHumanSegment["anchors"]> | undefined {
  const { offset: start }: IAutoMovieMotionHumanSegment = segment;
  const { end, events } = segment.motion;
  const finish: number = start + end;
  if (
    !person.holds.some(
      (held: IAutoMovieMotionHumanSegment.IHeld): boolean =>
        held.carry !== undefined &&
        held.source?.entry !== segment.entry &&
        held.start <= finish,
    )
  )
    return undefined;
  const { body } = person.performer;
  const borne: ReturnType<typeof prepareHumanCarry> = prepareHumanCarry(
    person.holds,
    segment,
  );
  const constantPose: boolean =
    segment.composed.representative(finish) <= start &&
    person.holds.every((held: IAutoMovieMotionHumanSegment.IHeld): boolean => {
      const captured: number =
        held.source === undefined
          ? -Infinity
          : Math.max(held.start, held.source.end);
      return (
        !(held.start > start && held.start <= finish) &&
        !(held.end > start && held.end <= finish) &&
        !(captured > start && captured <= finish)
      );
    });
  let times: readonly number[];
  if (constantPose) {
    times = end === 0 ? [start] : [start, finish];
  } else {
    const spacing: number = 1 / HUMAN_ARM_PLANNED_LEAST;
    const last: number = Math.ceil(end / spacing - 1e-9);
    times = Array.from(
      { length: last + 1 },
      (_: unknown, i: number): number =>
        start + Math.min(end, i * spacing),
    );
  }
  if (
    !times.some((t: number): boolean =>
      borne(t).some(
        ({ carry }: IAutoMovieMotionHumanSegment.IHeld): boolean =>
          carry !== undefined,
      ),
    )
  )
    return undefined;
  const { leaf }: IAutoMovieMotionHumanComposed = segment.composed;
  // Only a failed continuation needs recovery readers. Share their setup
  // between recovery branches without sharing any branch's posture samples.
  let posed: ReturnType<typeof preparePosedHumanFrame> | undefined;
  const angles: Partial<Record<TrajectoryHumanElbowPathLimb, ReturnType<typeof prepareHumanArmAnglesAngles>>> = {};
  const seeds: Partial<Record<TrajectoryHumanElbowPathLimb, ReturnType<typeof prepareTrajectoryHumanElbowPathSeed>>> = {};

  type Shown = IAutoMovieMotionHumanComposed.IShown;
  type Branch = "over" | "without";
  type Recovery = NonNullable<ITrajectoryHumanElbowPathTrajectory<Shown>["recovery"]>;
  type Path = NonNullable<ReturnType<Recovery>>;

  function read(t: number, fits?: ICarryStage): Shown {
    return leaf(
      t,
      fits === undefined
        ? undefined
        : {
            fits,
            tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
          },
    );
  }
  // A fade has independent arms above and below it. Replan only the layer
  // that failed. A final contact refit acts on the blended pose instead.
  function path(branches: readonly Branch[], contact: boolean): Path {
    let poses: Map<number, IAutoMovieMotionHumanPosture> | undefined;
    function stage(knot: Shown): ICarryStage | undefined {
      let layer: ICarryStage | undefined = knot.fits;
      for (const branch of branches) layer = layer?.[branch];
      return layer;
    }
    function goals(t: number): IAutoMovieMotionHumanPosture {
      const previous: IAutoMovieMotionHumanPosture | undefined = poses?.get(t);
      if (previous !== undefined) return previous;
      const knot: Shown = read(t);
      const layer: ICarryStage | undefined = stage(knot);
      const posture: IAutoMovieMotionHumanPosture =
        (contact ? layer?.contactPose : layer?.carryPose) ??
        { ...knot.posture, limbs: {} };
      poses ??= new Map();
      poses.set(t, posture);
      return posture;
    }
    function placed(
      layer: ICarryStage,
      depth: number,
      limb: TrajectoryHumanElbowPathLimb,
      seed: IAutoMovieSwivelSeed | null,
    ): ICarryStage {
      const branch: Branch | undefined = branches[depth];
      if (branch !== undefined) {
        const inner: ICarryStage | undefined = layer[branch];
        return inner === undefined
          ? layer
          : {
              ...layer,
              [branch]: placed(inner, depth + 1, limb, seed),
            };
      }
      return contact
        ? {
            ...layer,
            prescribeContact: limb,
            contact: { ...layer.contact, [limb]: seed },
          }
        : {
            ...layer,
            prescribeCarry: limb,
            carried: { ...layer.carried, [limb]: seed },
          };
    }
    return {
      posture: goals,
      arm(
        knot: Shown,
        _k: number,
        limb: TrajectoryHumanElbowPathLimb,
      ): IAutoMovieMotionHumanArmAngles.IAngles {
        const base: IAutoMovieMotionHumanPosture = contact
          ? knot.posture
          : (stage(knot)?.carryPose ?? knot.posture);
        posed ??= preparePosedHumanFrame(body);
        const readAngles: ReturnType<typeof prepareHumanArmAnglesAngles> =
          angles[limb] ??= prepareHumanArmAnglesAngles(limb === "leftArm" ? "left" : "right");
        return readAngles(posed(base));
      },
      seed(
        knot: Shown,
        limb: TrajectoryHumanElbowPathLimb,
      ): IAutoMovieSwivelSeed | undefined {
        const layer: ICarryStage | undefined = stage(knot);
        return (contact ? layer?.contact : layer?.carried)?.[limb] ?? undefined;
      },
      planned(
        k: number,
        before: Shown,
        limb: TrajectoryHumanElbowPathLimb,
        arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
      ): Shown {
        const t: number = times[k]!;
        const readSeed: ReturnType<typeof prepareTrajectoryHumanElbowPathSeed> =
          seeds[limb] ??= prepareTrajectoryHumanElbowPathSeed(body, limb);
        const seed: IAutoMovieSwivelSeed | null = readSeed(goals(t), arm);
        return read(t, placed(before.fits, 0, limb, seed));
      },
    };
  }
  function failed(
    layer: ICarryStage,
    branches: readonly Branch[],
  ): Path | undefined {
    if (layer.admission?.success === false)
      return path(branches, layer.contactPose !== undefined);
    return (layer.over === undefined ? undefined : failed(layer.over, [...branches, "over"])) ??
      (layer.without === undefined ? undefined : failed(layer.without, [...branches, "without"]));
  }
  const laid: ReturnType<typeof trajectoryHumanElbowPathLaid<Shown>> =
    trajectoryHumanElbowPathLaid<Shown>({
      ...path([], false),
      body,
      times,
      instants: events.map(
        (event: IAutoMovieMotionEvent): number => start + event.time,
      ),
      first: (): Shown => read(times[0]!),
      next: (k: number, before: Shown): Shown => read(times[k]!, before.fits),
      admission: (knot: Shown): ICarryStage["admission"] =>
        carryAdmission(knot.fits),
      recovery: (knot: Shown): Path | undefined => failed(knot.fits, []),
    });
  const knots: readonly IAutoMovieMotionHumanComposed.IShown[] = laid.value;
  // Only the selected knots count. A trial path the solver replaced may
  // have missed a carry that the retained branch satisfies.
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  function collect(fits: IAutoMovieMotionHumanComposed.IFits): void {
    const { admission, over, without }: IAutoMovieMotionHumanComposed.IFits = fits;
    if (admission?.warnings !== undefined) warnings.push(...admission.warnings);
    if (admission?.success === false) errors.push(...admission.errors);
    if (over !== undefined) collect(over);
    if (without !== undefined) collect(without);
  }
  for (const knot of knots) collect(knot.fits);
  if (laid.warnings !== undefined) warnings.push(...laid.warnings);
  if (!laid.success) return {
    success: false, value: undefined, errors: [...errors, ...laid.errors], warnings,
  };
  const admittedClean: boolean = errors.length === 0 && warnings.length === 0;
  const baked: IBakedCarry | undefined =
    admittedClean
      ? person.overlays.length === 0
        ? bakeConstantChestCarry(times, knots, borne)
        : { admitted: true }
      : undefined;
  const value: ReturnType<typeof prepareAnchors> = prepareAnchors(
    times,
    knots.map(
      ({
        fits,
      }: IAutoMovieMotionHumanComposed.IShown): IAutoMovieMotionHumanComposed.IFits =>
        fits,
    ),
    baked,
  );
  const notes: Pick<NonNullable<ReturnType<typeof anchored>>, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...notes }
    : { success: false, value, errors, ...notes };
}

/** Pass failures to replanning. Only retained knots contribute warnings. */
function carryAdmission(layer: ICarryStage): ICarryStage["admission"] {
  let failure: ICarryStage["admission"] = layer.admission?.success === false
    ? layer.admission
    : undefined;
  for (const child of [layer.over, layer.without]) {
    if (child === undefined) continue;
    const inner: ICarryStage["admission"] = carryAdmission(child);
    if (inner?.success !== false) continue;
    failure = failure?.success === false
      ? { success: false, value: null, errors: [...failure.errors, ...inner.errors] }
      : inner;
  }
  return failure;
}

/**
 * The anchors' course, stage by stage. An arm both anchors around a second fit
 * on one branch lies on the minimum-jerk path through its run of anchors; any
 * other takes the nearer anchor's seed, the other's where only it fits the arm.
 */
function prepareAnchors(
  times: readonly number[],
  fits: readonly (IAutoMovieMotionHumanComposed.IFits | undefined)[],
  baked?: IBakedCarry,
): (t: number) => IAutoMovieMotionHumanComposed.IAnchors {
  const carried: (
    t: number,
  ) => IAutoMovieMotionHumanResolveHumanPosture.INear = prepareCarried(
    times,
    fits,
  );
  const over: ReturnType<typeof prepareInner> = prepareInner(
    times,
    fits.map(
      (
        one: IAutoMovieMotionHumanComposed.IFits | undefined,
      ): IAutoMovieMotionHumanComposed.IFits | undefined => one?.over,
    ),
  );
  const without: ReturnType<typeof prepareInner> = prepareInner(
    times,
    fits.map(
      (
        one: IAutoMovieMotionHumanComposed.IFits | undefined,
      ): IAutoMovieMotionHumanComposed.IFits | undefined => one?.without,
    ),
  );
  const contact: ReturnType<typeof prepareCarried> | undefined =
    fits.some((fit): boolean => fit?.contact !== undefined)
      ? prepareCarried(times, fits, "contact")
      : undefined;
  return (t: number): IContactAnchors => ({
    carried: carried(t),
    ...(contact === undefined ? {} : { contact: contact(t) }),
    ...(over === undefined ? {} : { over: over(t) }),
    ...(without === undefined ? {} : { without: without(t) }),
    ...(baked === undefined ? {} : { [CARRIED_BAKED]: baked }),
  });
}

/**
 * A stage's anchors; none where no anchor has the stage.
 */
function prepareInner(
  times: readonly number[],
  fits: readonly (IAutoMovieMotionHumanComposed.IFits | undefined)[],
): ReturnType<typeof prepareAnchors> | undefined {
  return fits.every(
    (one: IAutoMovieMotionHumanComposed.IFits | undefined): boolean =>
      one === undefined,
  )
    ? undefined
    : prepareAnchors(times, fits);
}

/**
 * One stage's carried arms, each placed at its seed.
 */
function prepareCarried(
  times: readonly number[],
  fits: readonly (IAutoMovieMotionHumanComposed.IFits | undefined)[],
  source: "carried" | "contact" = "carried",
): (t: number) => IAutoMovieMotionHumanResolveHumanPosture.INear {
  const left: ReturnType<typeof prepareArm> = prepareArm(
    times,
    fits,
    "leftArm",
    source,
  );
  const right: ReturnType<typeof prepareArm> = prepareArm(
    times,
    fits,
    "rightArm",
    source,
  );
  return (t: number): IAutoMovieMotionHumanResolveHumanPosture.INear => {
    const leftArm: IAutoMovieSwivelNear | undefined = left(t);
    const rightArm: IAutoMovieSwivelNear | undefined = right(t);
    return {
      ...(leftArm === undefined ? {} : { leftArm }),
      ...(rightArm === undefined ? {} : { rightArm }),
    };
  };
}

/**
 * One carried arm's seed at a second; none where neither anchor around it fits
 * the arm.
 */
function prepareArm(
  times: readonly number[],
  fits: readonly (IAutoMovieMotionHumanComposed.IFits | undefined)[],
  limb: TrajectoryHumanElbowPathLimb,
  source: "carried" | "contact",
): (t: number) => IAutoMovieSwivelNear | undefined {
  const seeds: readonly (IAutoMovieSwivelSeed | undefined)[] = fits.map(
    (
      one: IAutoMovieMotionHumanComposed.IFits | undefined,
    ): IAutoMovieSwivelSeed | undefined => one?.[source]?.[limb] ?? undefined,
  );
  if (
    seeds.every(
      (seed: IAutoMovieSwivelSeed | undefined): boolean => seed === undefined,
    )
  )
    return (): undefined => undefined;
  const knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[] = seeds.map(
    (
      seed: IAutoMovieSwivelSeed | undefined,
      i: number,
    ): ITrajectoryLimbSwivelKnotsSwivelKnot => ({
      time: times[i]!,
      seeds: seed === undefined ? {} : { [limb]: seed },
    }),
  );
  const rates: readonly TrajectoryLimbSwivelKnotsRates[] =
    trajectoryLimbSwivelKnotsRates(knots, [limb]);
  const paths: readonly (Path | undefined)[] = seeds
    .slice(1)
    .map((
      next: IAutoMovieSwivelSeed | undefined,
      i: number,
    ): Path | undefined =>
      next !== undefined && seeds[i]?.branch === next.branch
        ? prepareTrajectoryLimbSwivelKnotsBetween(
            knots[i]!,
            knots[i + 1]!,
            rates[i]!,
            rates[i + 1]!,
          )
        : undefined,
    );
  const start: number = times[0]!;
  const last: number = times.length - 1;
  const segment: (t: number) => number =
    times.length < 2
      ? (): number => 0
      : AutoMovieCoreKeyframeSearch.prepareSegment(
          times.length,
          (i: number): number => times[i]!,
          "next",
        );
  return (t: number): IAutoMovieSwivelNear | undefined => {
    // The anchor at or before the second; an anchor second is the start of its
    // interval, so it reads the same path as the seconds around it.
    const clamped: number = Math.min(times[last]!, Math.max(start, t));
    const k: number = segment(clamped);
    const path: Path | undefined = paths[k];
    const next: number = Math.min(last, k + 1);
    const nearer: boolean =
      next === k || (clamped - times[k]!) / (times[next]! - times[k]!) < 0.5;
    const seed: IAutoMovieSwivelSeed | undefined =
      path === undefined
        ? nearer
          ? (seeds[k] ?? seeds[next])
          : (seeds[next] ?? seeds[k])
        : path(clamped)[limb];
    return seed === undefined
      ? undefined
      : {
          ...seed,
          tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
          prescribed: true,
        };
  };
}

/**
 * The arms' seeds between two anchors.
 */
type Path = ReturnType<typeof prepareTrajectoryLimbSwivelKnotsBetween>;

/**
 * Bake constant chest-carried arm joint angles when every anchor knot agrees
 * within 1e-4 deg, allowing O(1) playback without live arm IK or admission.
 */
function bakeConstantChestCarry(
  times: readonly number[],
  knots: readonly IAutoMovieMotionHumanComposed.IShown[],
  borne: (t: number) => readonly IAutoMovieMotionHumanSegment.IHeld[],
): IBakedCarry {
  if (knots.length < 2) return { admitted: true };
  const leftArm: IBakedCarryArm | undefined = bakeSide(
    times,
    knots,
    borne,
    "left",
    "leftArm",
    "leftShoulder",
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
  );
  const rightArm: IBakedCarryArm | undefined = bakeSide(
    times,
    knots,
    borne,
    "right",
    "rightArm",
    "rightShoulder",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  );
  return {
    admitted: true,
    ...(leftArm === undefined ? {} : { leftArm }),
    ...(rightArm === undefined ? {} : { rightArm }),
  };
}

function bakeSide(
  times: readonly number[],
  knots: readonly IAutoMovieMotionHumanComposed.IShown[],
  borne: (t: number) => readonly IAutoMovieMotionHumanSegment.IHeld[],
  side: "left" | "right",
  limb: TrajectoryHumanElbowPathLimb,
  shoulderBone: IBakedCarryArm["shoulderBone"],
  upperBone: IBakedCarryArm["upperBone"],
  lowerBone: IBakedCarryArm["lowerBone"],
  effectorBone: IBakedCarryArm["effectorBone"],
): IBakedCarryArm | undefined {
  const firstCarry: IAutoMovieMotionHumanSegment.ICarry | undefined = borne(
    times[0]!,
  ).find((held) => held.side === side)?.carry;
  if (firstCarry === undefined || firstCarry.frame !== "chest")
    return undefined;
  const firstKnot: IAutoMovieMotionHumanComposed.IShown = knots[0]!;
  const firstSeed: IAutoMovieSwivelSeed | null | undefined =
    firstKnot.fits.carried[limb];
  if (firstSeed === undefined) return undefined;
  const firstJoints = firstKnot.posture.joints;
  const shoulder = readTriple(firstJoints[shoulderBone]);
  const upper = readTriple(firstJoints[upperBone]);
  const lower = readTriple(firstJoints[lowerBone]);
  const effector = readTriple(firstJoints[effectorBone]);
  for (let k: number = 1; k < knots.length; ++k) {
    const carry = borne(times[k]!).find((held) => held.side === side)?.carry;
    if (carry !== firstCarry) return undefined;
    const knot: IAutoMovieMotionHumanComposed.IShown = knots[k]!;
    const seed: IAutoMovieSwivelSeed | null | undefined =
      knot.fits.carried[limb];
    if (seed === undefined) return undefined;
    if (
      (seed === null) !== (firstSeed === null) ||
      (seed !== null &&
        firstSeed !== null &&
        (seed.branch !== firstSeed.branch ||
          Math.abs(seed.swivel - firstSeed.swivel) > 1e-3))
    )
      return undefined;
    const j = knot.posture.joints;
    if (
      !closeTriple(j[shoulderBone], shoulder, 1e-6) ||
      !closeTriple(j[upperBone], upper, 1e-4) ||
      !closeTriple(j[lowerBone], lower, 1e-4) ||
      !closeTriple(j[effectorBone], effector, 1e-4)
    )
      return undefined;
  }
  return {
    carry: firstCarry,
    shoulderBone,
    shoulder,
    upperBone,
    upper,
    lowerBone,
    lower,
    effectorBone,
    effector,
    seed: firstSeed,
  };
}

function readTriple(
  value: readonly [number, number, number] | undefined,
): readonly [number, number, number] {
  return value === undefined ? [0, 0, 0] : [value[0], value[1], value[2]];
}

function closeTriple(
  actual: readonly [number, number, number] | undefined,
  expected: readonly [number, number, number],
  tolerance: number,
): boolean {
  const a0: number = actual === undefined ? 0 : actual[0];
  const a1: number = actual === undefined ? 0 : actual[1];
  const a2: number = actual === undefined ? 0 : actual[2];
  return (
    Math.abs(a0 - expected[0]) <= tolerance &&
    Math.abs(a1 - expected[1]) <= tolerance &&
    Math.abs(a2 - expected[2]) <= tolerance
  );
}
