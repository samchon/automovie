import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTargetPerson,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandFrame, type AutoMovieMotionHumanChainCore } from "@automovie/motions";
import assert from "node:assert/strict";

import { PlaygroundChain } from "../playground/package/PlaygroundChain";
import { playgroundActionIds } from "../playground/package/playgroundActionIds";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IPlaygroundTimeline } from "../playground/structures/IPlaygroundTimeline";
import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { prepareContactTrack } from "./prepareContactTrack";

/** One bare-hand touch on a partner, as its action declares it to the compiler. */
interface ITouch {
  /** The hand. */
  side: AutoMovieHumanSide;

  /** The hand surface that lands. */
  surface: IAutoMovieMotionHumanHand.Surface;

  /** The partner's region it lands on. */
  target: IAutoMovieMotionTargetPerson;

  /** Metres from the region's own point within which the declaration lets it land. */
  radius: number;

  /** The instant the hand arrives. */
  start: string;

  /** The instant it leaves; the action's end when absent. */
  end: string | undefined;

  /** Whether the hand rests between them, with no stroke repeated over the touch. */
  still: boolean;
}

/** A touch on a partner whose place this check cannot read. */
interface IUnread {
  /** The hand. */
  side: AutoMovieHumanSide;

  /** The declared target's variant. */
  unread: string;
}

/** A partner's region and how far from its point a target may lie. */
interface IPlace {
  /** The partner's region. */
  target: IAutoMovieMotionTargetPerson;

  /** Metres from the region's point. */
  radius: number;
}

/** What one landing is read from. */
interface ILanding {
  /** The session that played the take. */
  compiler: AutoMovieCompiler;
  label: string;
  subject: string;
  segment: IAutoMoviePerformanceReader.IAction;
  touch: ITouch | IUnread;
  /** Whether partner reactions synced to the action are read with this touch. */
  first: boolean;
  span: IPlaygroundTimeline.ISpan | undefined;
  performance: IAutoMoviePerformanceReader;
  decoded: IDecoded;
  composition: IPlaygroundComposition;
}

/** The decoded take's pose readers. */
type IDecoded = ReturnType<typeof prepareContactTrack>;

/** A pose reader of one source, by film second. */
type Poses = (time: number) => IAutoMovieResolvedBones;

/** Bind one source's poses of a performer, for the bones demanded. */
type Source = (performer: string, demand: ReadonlySet<AutoMovieHumanoidBone>) => Poses;

/** Bones that place a hand's surfaces: the hand and its digits. */
const DIGITS: RegExp = /(Hand|Thumb|Index|Middle|Ring|Little)/;

/**
 * Verify every bare-hand touch on a partner in every played take, from the
 * decoded stored track and from the displayed performance.
 *
 * A touch is whatever an action declares to the compiler as one: an arm's goal
 * stage marked `touch` whose hand surface lands on another performer's region.
 * Its side, surface, region and instants are read from that declaration, so a
 * new act is read without an entry here. A staged miss declares no touch. A
 * touch on a partner at a place that no region with a radius expresses is a
 * failure of its own, never a silent pass.
 *
 * Scenarios, each on both pose sources:
 *
 * 1. At the decoded arrival, the hand surface lies within the 5-mm site bound
 *    of the partner's displayed region point, or of the disc about it that the
 *    declaration allows.
 * 2. A hand that rests keeps that bound on every displayed frame and cue until
 *    it leaves, and slides no more than the 5-mm slip bound in the frame of the
 *    partner's region bone.
 * 3. A partner reaction synced to the action's anchor at its decisive instant
 *    starts at the decoded arrival, plus its authored offset.
 *
 * The instants come from the decoded timeline. The decoded track and the
 * performance's displayed bones are each read at them. Both readings share
 * the body's region and hand-surface geometry with the motion planner, so the
 * check is independent of the plan, not of that geometry.
 *
 * @todo The compiler publishes no contact window for a bare hand's touch on a
 *   partner. Once `performance.contacts` carries it with its surface and
 *   region, read the touches from there and drop the walk over the plays.
 */
export namespace checkPartnerContacts {
  /** One authored landing as a played take displays it. */
  export interface IContact {
    /** The take, performer and action, for the report. */
    label: string;

    /** The performer's action. */
    action: string;

    /** The touched partner and region; null when the declared place cannot be read. */
    target: IAutoMovieMotionTargetPerson | null;

    /** The hand that touches. */
    side: AutoMovieHumanSide;

    /** The decoded film second the hand arrives; NaN when it has none. */
    ready: number;

    /** The decoded film second the hand leaves; NaN when it has none. */
    relax: number;

    /** Every broken bound, one line each. */
    failures: string[];
  }

  /** Every take of every composed scene with two or more performers. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.filter(
    ({ composition }: IScene): boolean => composition !== null && composition.performers.length > 1,
  ).map(({ id, takes }: IScene): checkSceneTakes.IReader => ({
    scene: id,
    takes: takes.map((_: IScene.ITake, index: number): number => index),
    read,
  }));

  /**
   * Assert scenarios 1 to 3 on one played take.
   *
   * @param played The take as its job played it.
   * @returns How many touches it judged.
   * @throws AssertionError Naming every broken bound.
   */
  export function read(played: checkSceneTakes.IPlayed): number {
    const contacts: IContact[] = measure(played);
    const failures: string[] = contacts.flatMap(
      (contact: IContact): string[] => contact.failures,
    );
    assert(failures.length === 0, failures.join("\n"));
    return contacts.length;
  }

  /**
   * Measure each touch of one played take.
   *
   * @param played The take as its job played it.
   * @returns Each touch read, performer by performer in declared order.
   */
  export function measure(played: checkSceneTakes.IPlayed): IContact[] {
    const { performance, baked, composition, take } = played;
    const decoded: IDecoded = prepareContactTrack(baked);
    const contacts: IContact[] = [];
    const people: ReadonlySet<string> = new Set(
      composition.performers.map(({ subject }: IPlaygroundComposition.IPerformer): string => subject),
    );
    const chains: IAutoMovieResult<ReadonlyMap<string, AutoMovieMotionHumanChainCore>, IAutoMovieError> =
      PlaygroundChain.build(composition);
    assert(chains.success, `${take.label} declares no playable actions`);
    for (const [subject, chain] of chains.value) {
      const segments = readPerformance.actions(performance, subject, false);
      for (const action of chain.actions) {
        const touches: (ITouch | IUnread)[] = touchesOf(action, subject, people);
        if (touches.length === 0) continue;
        const segment = segments.find((candidate): boolean => candidate.action === action.id);
        if (segment === undefined) {
          contacts.push(...touches.map(({ side }): IContact => ({
            label: `${take.label} ${subject}.${action.id}`,
            action: action.id,
            target: null,
            side,
            ready: Number.NaN,
            relax: Number.NaN,
            failures: [`${take.label} ${subject}.${action.id} declares a ${side} hand's touch and is not placed`],
          })));
          continue;
        }
        for (const [index, touch] of touches.entries())
          contacts.push(
            land({
              compiler: played.compiler,
              label: `${take.label} ${subject}.${segment.action}`,
              subject,
              segment,
              touch,
              first: index === 0,
              span: span(baked.timeline, subject, segments, segment),
              performance,
              decoded,
              composition,
            }),
          );
      }
    }
    return contacts;
  }
}

/** Read one touch on both pose sources. */
function land(input: ILanding): checkPartnerContacts.IContact {
  const { compiler, label, subject, segment, touch, span: placed, performance, decoded, composition } = input;
  const failures: string[] = [];
  const contact: checkPartnerContacts.IContact = {
    label,
    action: segment.program,
    target: null,
    side: touch.side,
    ready: Number.NaN,
    relax: Number.NaN,
    failures,
  };
  if ("unread" in touch) {
    failures.push(`${label} ${touch.side} hand touches a partner at a place no check reads: ${touch.unread}`);
    return contact;
  }
  const { side, surface, target, radius, still } = touch;
  contact.target = target;
  if (placed === undefined) {
    failures.push(`${label} has no decoded timeline span`);
    return contact;
  }
  const ready: number | undefined = cue(placed, touch.start);
  const relax: number | undefined = touch.end === undefined ? placed.to : cue(placed, touch.end);
  if (ready === undefined || relax === undefined || ready >= relax) {
    failures.push(`${label} has no decoded ${touch.start} before ${touch.end ?? "its end"}`);
    return contact;
  }
  contact.ready = ready;
  contact.relax = relax;

  const body = readPerformance.bodyOf(composition, subject);
  const performed: Source = (performer: string): Poses => readPerformance.bones(performance, performer);
  const stored: Source = (performer: string, demand: ReadonlySet<AutoMovieHumanoidBone>): Poses => {
    const performerBody = readPerformance.bodyOf(composition, performer);
    return decoded.bones(performer, readPerformance.skeleton(compiler, performerBody, performer).bones, demand);
  };
  const sources: readonly (readonly [string, Source])[] = [
    ["performance", performed],
    ["decoded", stored],
  ];
  const times: readonly number[] = still
    ? contactTimes(ready, relax, placed.events.map(({ seconds }: IPlaygroundTimeline.IEvent): number => seconds))
    : [ready];
  const effector = readPerformance.prepareBoneSite(compiler, body, AutoMovieMotionHumanHandFrame.site(side, surface), subject);
  const targetRegion = readPerformance.prepareBoneSite(
    compiler,
    readPerformance.bodyOf(composition, target.subject), target.region, target.subject,
  );
  const index: number = AutoMovieGeometryBoneIndex[targetRegion.site.bone];
  for (const [source, prepare] of sources) {
    const hand: Poses = prepare(subject, digits(compiler, body, subject, side));
    const region: Poses = prepare(target.subject, new Set<AutoMovieHumanoidBone>([targetRegion.site.bone]));
    const name: string = `${source} ${label} ${side} ${surface} on ${target.subject}.${target.region}`;
    let settled: IAutoMovieVector3 | undefined;
    for (const time of times) {
      const targetBones = region(time);
      const bone: IAutoMovieResolvedBone = targetBones[index]!;
      const at: IAutoMovieVector3 = targetRegion.at(targetBones).point;
      const reached: IAutoMovieVector3 = effector.at(hand(time)).point;
      const gap: number = AutoMovieGeometryVector3.distance(reached, at) - radius;
      if (gap > AutoMovieGeometryFilmToleranceOperations.FILM_SITE)
        failures.push(`${name} is ${millimetres(gap)} mm off the region at ${time} s`);
      const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(bone.worldRotation),
        AutoMovieGeometryVector3.subtract(reached, bone.worldPosition),
      );
      settled ??= local;
      const slip: number = AutoMovieGeometryVector3.distance(local, settled);
      if (slip > AutoMovieGeometryFilmToleranceOperations.FILM_SLIP)
        failures.push(`${name} slips ${millimetres(slip)} mm on the region at ${time} s`);
    }
  }
  if (input.first) failures.push(...react(input, ready));
  return contact;
}

/**
 * Check that each partner reaction synced to the action's anchor at its
 * decisive instant starts at the decoded arrival.
 */
function react(input: ILanding, ready: number): string[] {
  const { label, segment, performance, composition } = input;
  const failures: string[] = [];
  for (const performer of composition.performers) {
    if (performer.subject === input.subject) continue;
    const seen: Map<string, number> = new Map<string, number>();
    const segments = readPerformance.actions(performance, performer.subject, false);
    for (const { id, action } of playgroundActionIds(composition.performers).get(performer.subject)!) {
      const key: string = `${action.name}/${id}`;
      const occurrence: number = seen.get(key) ?? 0;
      seen.set(key, occurrence + 1);
      const sync: IPlaygroundComposition.IAction["sync"] = action.sync;
      if (
        sync?.of !== segment.action ||
        sync.event !== undefined ||
        sync.align !== undefined ||
        sync.latency !== undefined ||
        sync.hit !== undefined
      )
        continue;
      const reaction = segments.filter(
        (candidate): boolean =>
          candidate.program === action.name && candidate.action === id,
      )[occurrence];
      const expected: number = ready + (sync.offset ?? 0);
      if (reaction === undefined)
        failures.push(`${label}: ${performer.subject}.${id} is not placed`);
      else if (Math.abs(reaction.entry - expected) > 1e-6)
        failures.push(
          `${label}: ${performer.subject}.${id} starts at ${reaction.entry} s, not at the landing's ${expected} s`,
        );
    }
  }
  return failures;
}

/** The decoded span a performer's segment was stored as. */
function span(
  timeline: IPlaygroundTimeline,
  subject: string,
  segments: readonly IAutoMoviePerformanceReader.IAction[],
  segment: IAutoMoviePerformanceReader.IAction,
): IPlaygroundTimeline.ISpan | undefined {
  const same = (name: string, id: string): boolean => name === segment.program && id === segment.action;
  const occurrence: number = segments
    .slice(0, segments.indexOf(segment))
    .filter((other): boolean => same(other.program, other.action)).length;
  return timeline.tracks
    .find((track: IPlaygroundTimeline.ITrack): boolean => track.subject === subject)
    ?.spans.filter((stored: IPlaygroundTimeline.ISpan): boolean => !stored.overlay && same(stored.name, stored.id))[
      occurrence
    ];
}

/** A named instant of a decoded span. */
function cue(placed: IPlaygroundTimeline.ISpan, name: string): number | undefined {
  return placed.events.find((event: IPlaygroundTimeline.IEvent): boolean => event.name === name)?.seconds;
}

/** The bare-hand touches on other performers that one action declares, in declared order. */
function touchesOf(
  action: IAutoMovieMotionPerformance.IAction,
  self: string,
  people: ReadonlySet<string>,
): (ITouch | IUnread)[] {
  return action.bindings.flatMap((entry): (ITouch | IUnread)[] => {
    if (entry.type !== "human" || entry.binding === undefined) return [];
    const { groups, operands } = entry.binding;
    const parts: readonly IAutoMovieMotionHumanOperand[] = [
      ...Object.values(groups ?? {}).flat(),
      ...Object.values(operands ?? {}),
    ];
    return parts.flatMap((part: IAutoMovieMotionHumanOperand): (ITouch | IUnread)[] => {
      if (part.type !== "reachArm") return [];
      const { side, stages, back } = part.props;
      const still: boolean = !parts.some((other: IAutoMovieMotionHumanOperand): boolean =>
        other.type === "of" && other.props.effector?.type === "hand" && other.props.effector.side === side);
      return stages.flatMap((stage, index: number): (ITouch | IUnread)[] => {
        if (stage.type !== "goal" || stage.touch !== true || stage.goal.effector.type !== "hand") return [];
        const { surface = "palm" } = stage.goal.effector;
        const place: IPlace | string | null = stage.goal.offset === undefined
          ? placeOf(stage.goal.target, self, people)
          : partnerOf(stage.goal.target, self, people) ? "offset" : null;
        if (place === null) return [];
        if (typeof place === "string") return [{ side, unread: place }];
        return [{ side, surface, ...place, start: stage.start, end: stage.end ?? stages[index + 1]?.start ?? back, still }];
      });
    });
  });
}

/**
 * Where a target lies on a partner: a region and the radius about its point,
 * the target's variant when it lies elsewhere on one, or null when it names no
 * partner.
 */
function placeOf(
  target: IAutoMovieMotionFrameTarget | IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre,
  self: string,
  people: ReadonlySet<string>,
): IPlace | string | null {
  if (!partnerOf(target, self, people)) return null;
  if (!("type" in target)) {
    if (target.kind !== "person") return target.kind;
    return target.tangent === undefined ? { target, radius: 0 } : "tangent";
  }
  if (target.type === "site" && target.entity !== undefined)
    return {
      target: { kind: "person", subject: target.entity, region: target.site as AutoMovieHumanoidRegion },
      radius: 0,
    };
  if (target.type === "surfacePatch" && target.placement.type !== "depth") {
    const centre: IPlace | string | null = placeOf(target.of, self, people);
    if (centre === null || typeof centre === "string") return centre;
    const { placement } = target;
    return {
      ...centre,
      radius: centre.radius +
        (placement.type === "nearest" ? placement.radius : Math.hypot(placement.up, placement.out)),
    };
  }
  return target.type;
}

/** Whether a target is placed on another performer, itself or through the frame it starts from. */
function partnerOf(target: object, self: string, people: ReadonlySet<string>): boolean {
  for (const key of ["entity", "subject"] as const) {
    const named: unknown = (target as Partial<Record<typeof key, unknown>>)[key];
    if (typeof named === "string" && named !== self && people.has(named)) return true;
  }
  return "of" in target && typeof target.of === "object" && target.of !== null && partnerOf(target.of, self, people);
}

/** The rig bones that place one hand's surfaces. */
function digits(
  compiler: AutoMovieCompiler,
  body: IPlaygroundComposition.Body,
  subject: string,
  side: AutoMovieHumanSide,
): ReadonlySet<AutoMovieHumanoidBone> {
  return new Set<AutoMovieHumanoidBone>(
    readPerformance.skeleton(compiler, body, subject).bones
      .map(({ bone }): AutoMovieHumanoidBone => bone)
      .filter((bone: AutoMovieHumanoidBone): boolean => bone.startsWith(side) && DIGITS.test(bone)),
  );
}

/** Metres as millimetres to a tenth. */
function millimetres(metres: number): string {
  return (metres * 1000).toFixed(1);
}
