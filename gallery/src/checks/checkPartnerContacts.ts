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
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTouchEffectors,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionTargetPerson,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandFrame } from "@automovie/motions";
import assert from "node:assert/strict";

import { playgroundActionIds } from "../playground/package/playgroundActionIds";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { IPlaygroundTimeline } from "../playground/structures/IPlaygroundTimeline";
import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { contactTimes } from "./contactTimes";
import { prepareContactTrack } from "./prepareContactTrack";

/** A touch row's hand part and kind, as its law fixes them over the authored parameters. */
interface ILaw {
  /** The hand part, when the row fixes it. */
  effector?: IAutoMovieMotionHumanTouchEffectors.With;

  /** The kind, when the row fixes it. */
  kind?: IAutoMovieMotionHumanTouchForm.Kind;
}

/** The hand surfaces one hand part can meet its region with, and the hand's shape. */
interface IPart {
  /** Candidate surfaces; the one nearest the region is the contact. */
  surfaces: readonly IAutoMovieMotionHumanHand.Surface[];

  /** The hand's shape label. */
  shape: IAutoMovieMotionHumanHand.Shape;
}

/** One hand landing entry on a partner region. */
interface IHandContact {
  /** The partner's region the hand lands on. */
  target: IAutoMovieMotionTargetPerson;

  /** The hand side, when authored. */
  side?: AutoMovieHumanSide;

  /** The hand part. */
  effector: IAutoMovieMotionHumanTouchEffectors.With;
}

/** One bare-hand landing on a partner, as the composition authors it. */
interface IRow {
  /** The partner's region the first hand lands on. */
  target: IAutoMovieMotionTargetPerson;

  /** The partner's region the second hand lands on, if any. */
  other?: IAutoMovieMotionTargetPerson;

  /** The first hand, when authored. */
  hand?: AutoMovieHumanSide;

  /** The hand part. */
  effector: IAutoMovieMotionHumanTouchEffectors.With;

  /** All partner hand contacts, in authored order. */
  contacts: readonly IHandContact[];

  /** The kind. */
  kind: IAutoMovieMotionHumanTouchForm.Kind;
}

/** What one landing is read from. */
interface ILanding {
  label: string;
  subject: string;
  segment: IAutoMoviePerformanceReader.IAction;
  row: IRow;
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

/** A hand part's point on one pose, its surface nearest a region point. */
type Effector = (bones: IAutoMovieResolvedBones, toward: IAutoMovieVector3) => IAutoMovieVector3;

/**
 * The touch rows that lay a bare hand on a partner, with what each fixes over
 * its authored parameters (`AutoMovieMotionHumanSocial`,
 * `AutoMovieMotionHumanStageFight`): `touch` fixes nothing, and the touch law
 * lands a palm pat when the composition names neither.
 */
const LAWS: ReadonlyMap<string, ILaw> = new Map<string, ILaw>([
  ["touch", {}],
  ["shoulderPat", { effector: "palm", kind: "pat" }],
  ["comfort", { effector: "palm", kind: "hold" }],
  ["firmPress", { effector: "palm", kind: "press" }],
  ["flickOff", { effector: "fingertips", kind: "stroke" }],
  ["slap", { effector: "palm", kind: "tap" }],
  ["backhand", { effector: "handBack", kind: "tap" }],
  ["poke", { effector: "forefinger", kind: "tap" }],
  ["shove", { effector: "palm", kind: "press" }],
]);

/**
 * The surfaces each bare hand part lands with. A hand edge and a palm heel are
 * offsets from the palm that no hand surface names, so they are not read.
 */
const PARTS: ReadonlyMap<IAutoMovieMotionHumanTouchEffectors.With, IPart> = new Map<
  IAutoMovieMotionHumanTouchEffectors.With,
  IPart
>([
  ["palm", { surfaces: ["palm"], shape: "flat" }],
  ["fingertips", { surfaces: ["indexTip", "middleTip", "ringTip", "littleTip"], shape: "flat" }],
  ["forefinger", { surfaces: ["indexTip"], shape: "flat" }],
  ["handBack", { surfaces: ["handBack"], shape: "relaxed" }],
  ["fist", { surfaces: ["fist"], shape: "fist" }],
]);

/** The kinds whose hand rests still on its region from `ready` to `relax`. */
const STILL: ReadonlySet<IAutoMovieMotionHumanTouchForm.Kind> = new Set<IAutoMovieMotionHumanTouchForm.Kind>([
  "press",
  "squeeze",
  "hold",
]);

/** Bones that place a hand's surfaces: the hand and its digits. */
const DIGITS: RegExp = /(Hand|Thumb|Index|Middle|Ring|Little)/;

/**
 * Verify every bare-hand landing on a partner in every played take, from the
 * decoded stored track and from the displayed performance.
 *
 * A landing is a touch row (`touch`, a shoulder pat, comfort, a firm press, a
 * flick, a slap, a backhand, a poke or a shove) whose target is another
 * performer's region. The touch law lands the hand part on the region's own
 * point at `ready`; a press, a squeeze or a hold rests it there until `relax`.
 * A row that names a `site` offset, a held `prop`, a staged `clear` miss, or a
 * hand edge or palm heel, lands elsewhere and is not read here.
 *
 * Scenarios, each on both pose sources:
 *
 * 1. At the decoded `ready`, the hand part lies within the 5-mm site bound of
 *    the partner's displayed region point. Without an authored hand, the
 *    nearer hand is the one that landed; a second region takes the other hand.
 * 2. A resting kind keeps that bound on every displayed frame and cue to
 *    `relax`, and slides no more than the 5-mm slip bound in the frame of the
 *    partner's region bone.
 * 3. A partner reaction synced to the landing's anchor at its decisive
 *    instant starts at the decoded `ready`, plus its authored offset.
 *
 * The instants come from the decoded timeline. The decoded track and the
 * performance's displayed bones are each read at them. Both readings share
 * the body's region and hand-surface geometry with the motion planner, so the
 * check is independent of the plan, not of that geometry.
 */
export namespace checkPartnerContacts {
  /** One authored landing as a played take displays it. */
  export interface IContact {
    /** The take, performer and action, for the report. */
    label: string;

    /** The performer's action. */
    action: string;

    /** The touched partner and region. */
    target: IAutoMovieMotionTargetPerson;

    /** The hand read on `target`. */
    side: AutoMovieHumanSide;

    /** The decoded film second the hand arrives; NaN when it has none. */
    ready: number;

    /** The decoded film second the hand leaves; NaN when it has none. */
    relax: number;

    /** Every broken bound, one line each. */
    failures: string[];
  }

  /**
   * Every take of every played scene with a landing on a partner.
   *
   * The module builds this list as it loads, so the row tables it reads are
   * declared above this namespace.
   */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.filter(
    (scene: IScene): boolean => {
      if (scene.composition === null || scene.refusedUntil !== undefined) return false;
      const performers: ReadonlySet<string> = new Set(
        scene.composition.performers.map(({ subject }: IPlaygroundComposition.IPerformer): string => subject),
      );
      return scene.composition.performers.some(
        (performer: IPlaygroundComposition.IPerformer): boolean =>
          performer.actions.some(
            (action: IPlaygroundComposition.IAction): boolean =>
              row(action.name, action.params, performer.subject, performers) !== null,
          ),
      );
    },
  ).map(
    (scene: IScene): checkSceneTakes.IReader => ({
      scene: scene.id,
      takes: scene.takes.map((_take: IScene.ITake, index: number): number => index),
      read,
    }),
  );

  /**
   * Assert scenarios 1 to 3 on one played take.
   *
   * @param played The take as its job played it.
   * @throws AssertionError Naming every broken bound.
   */
  export function read(played: checkSceneTakes.IPlayed): void {
    const failures: string[] = measure(played).flatMap(
      (contact: IContact): string[] => contact.failures,
    );
    assert(failures.length === 0, failures.join("\n"));
  }

  /**
   * Measure each landing of one played take.
   *
   * @param played The take as its job played it.
   * @returns Each landing read, performer by performer in film order.
   */
  export function measure(played: checkSceneTakes.IPlayed): IContact[] {
    const { performance, baked, composition, take } = played;
    const decoded: IDecoded = prepareContactTrack(baked);
    const contacts: IContact[] = [];
    const performers: ReadonlySet<string> = new Set(
      composition.performers.map(({ subject }: IPlaygroundComposition.IPerformer): string => subject),
    );
    const identified = playgroundActionIds(composition.performers);
    for (const performer of composition.performers) {
      const { subject } = performer;
      const segments = readPerformance.actions(performance, subject, false);
      const authoredQueue = identified.get(subject)!;
      const seen = new Map<string, number>();
      for (const segment of segments) {
        const key = `${segment.program}/${segment.action}`;
        const occ = seen.get(key) ?? 0;
        seen.set(key, occ + 1);
        const authoredAction = authoredQueue.filter(
          ({ id, action }) => action.name === segment.program && id === segment.action,
        )[occ]?.action;
        if (authoredAction === undefined) continue;
        const authored: IRow | null = row(segment.program, authoredAction.params, subject, performers);
        if (authored === null) continue;
        contacts.push(
          land({
            label: `${take.label} ${subject}.${segment.action}`,
            subject,
            segment,
            row: authored,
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

/** Read one landing on both pose sources. */
function land(input: ILanding): checkPartnerContacts.IContact {
  const { label, subject, segment, row: authored, span: placed, performance, decoded, composition } = input;
  const failures: string[] = [];
  const contact: checkPartnerContacts.IContact = {
    label,
    action: segment.program,
    target: authored.target,
    side: authored.hand ?? "right",
    ready: Number.NaN,
    relax: Number.NaN,
    failures,
  };
  if (placed === undefined) {
    failures.push(`${label} has no decoded timeline span`);
    return contact;
  }
  const ready: number | undefined = cue(placed, "ready");
  const relax: number | undefined = cue(placed, "relax");
  if (ready === undefined || relax === undefined || ready >= relax) {
    failures.push(`${label} has no decoded ready before relax`);
    return contact;
  }
  contact.ready = ready;
  contact.relax = relax;

  const body = readPerformance.bodyOf(composition, subject);
  const performed: Source = (performer: string): Poses => readPerformance.bones(performance, performer);
  const stored: Source = (performer: string, demand: ReadonlySet<AutoMovieHumanoidBone>): Poses => {
    const performerBody = readPerformance.bodyOf(composition, performer);
    return decoded.bones(performer, readPerformance.skeleton(performerBody, performer).bones, demand);
  };
  const sources: readonly (readonly [string, Source])[] = [
    ["performance", performed],
    ["decoded", stored],
  ];
  const hands: Readonly<Record<AutoMovieHumanSide, ReadonlySet<AutoMovieHumanoidBone>>> = {
    left: digits(body, subject, "left"),
    right: digits(body, subject, "right"),
  };
  const effectorsFor = (
    eff: IAutoMovieMotionHumanTouchEffectors.With,
  ): Readonly<Record<AutoMovieHumanSide, Effector>> => {
    const part: IPart = PARTS.get(eff)!;
    return {
      left: effectorOf(body, subject, "left", part),
      right: effectorOf(body, subject, "right", part),
    };
  };
  const cues: number[] = [cue(placed, "strokeStart"), cue(placed, "strokeEnd")].filter(
    (time: number | undefined): time is number => time !== undefined,
  );
  const times: readonly number[] = STILL.has(authored.kind) ? contactTimes(ready, relax, cues) : [ready];

  const firstEffectors = effectorsFor(authored.effector);
  const first: AutoMovieHumanSide =
    authored.hand ?? nearer(composition, performed, firstEffectors, subject, authored.target, ready);
  contact.side = first;
  const regions: readonly {
    target: IAutoMovieMotionTargetPerson;
    side: AutoMovieHumanSide;
    effector: IAutoMovieMotionHumanTouchEffectors.With;
  }[] = authored.contacts.map((entry, idx) => ({
    target: entry.target,
    side: entry.side ?? (idx === 0 ? first : opposite(first)),
    effector: entry.effector,
  }));
  for (const { target, side, effector } of regions) {
    const targetRegion = regionOf(composition, target);
    if (targetRegion === undefined) {
      failures.push(`${label} names no ${target.subject}.${target.region} region`);
      continue;
    }
    const index: number = AutoMovieGeometryBoneIndex[targetRegion.site.bone];
    const eff = effector === authored.effector ? firstEffectors : effectorsFor(effector);
    for (const [source, prepare] of sources) {
      const hand: Poses = prepare(subject, hands[side]);
      const region: Poses = prepare(target.subject, new Set<AutoMovieHumanoidBone>([targetRegion.site.bone]));
      const name: string = `${source} ${label} ${side} ${effector} on ${target.subject}.${target.region}`;
      let settled: IAutoMovieVector3 | undefined;
      for (const time of times) {
        const targetBones = region(time);
        const bone: IAutoMovieResolvedBone = targetBones[index]!;
        const at: IAutoMovieVector3 = targetRegion.at(targetBones).point;
        const reached: IAutoMovieVector3 = eff[side](hand(time), at);
        const gap: number = AutoMovieGeometryVector3.distance(reached, at);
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
  }
  failures.push(...react(input, ready));
  return contact;
}

/**
 * Check that each partner reaction synced to the landing's anchor at its
 * decisive instant starts at the decoded `ready`.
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

/** Map a hand surface name from `touch.hands` to a tracked contact effector. */
function surfaceToEffector(surface: unknown): IAutoMovieMotionHumanTouchEffectors.With | undefined {
  switch (surface) {
    case "palm":
      return "palm";
    case "handBack":
      return "handBack";
    case "indexTip":
    case "indexPad":
      return "forefinger";
    case "middleTip":
    case "ringTip":
    case "littleTip":
      return "fingertips";
    default:
      return undefined;
  }
}

/** The authored landing of a touch row on a partner, or null when it lands no bare hand on one. */
function row(
  name: string,
  params: object,
  self: string,
  performers: ReadonlySet<string>,
): IRow | null {
  const law: ILaw | undefined = LAWS.get(name);
  if (law === undefined) return null;
  const merged: Record<string, unknown> = { ...params, ...law };
  if (
    merged.site !== undefined ||
    merged.prop !== undefined ||
    merged.clear !== undefined
  )
    return null;

  // Migrated `touch` template carries `hands: readonly [IHand] | readonly [IHand, IHand]`.
  if (Array.isArray(merged.hands)) {
    const entries: IHandContact[] = [];
    let repeating = false;
    for (const raw of merged.hands) {
      if (typeof raw !== "object" || raw === null) return null;
      const item = raw as Record<string, unknown>;
      const target = person(item.target, self, performers);
      if (target === undefined) return null;
      const effector = surfaceToEffector(item.surface);
      if (effector === undefined || !PARTS.has(effector)) return null;
      const side = item.side === "left" || item.side === "right" ? item.side : undefined;
      if (item.repeat !== undefined) repeating = true;
      entries.push({ target, ...(side === undefined ? {} : { side }), effector });
    }
    if (entries.length === 0) return null;
    const first = entries[0]!;
    const second = entries[1];
    return {
      target: first.target,
      ...(second === undefined ? {} : { other: second.target }),
      ...(first.side === undefined ? {} : { hand: first.side }),
      effector: first.effector,
      contacts: entries,
      kind: repeating ? "pat" : "hold",
    };
  }

  const target: IAutoMovieMotionTargetPerson | undefined = person(merged.target, self, performers);
  if (target === undefined) return null;
  const effector: IAutoMovieMotionHumanTouchEffectors.With =
    (merged.effector as IAutoMovieMotionHumanTouchEffectors.With | undefined) ?? "palm";
  if (!PARTS.has(effector)) return null;
  const other: IAutoMovieMotionTargetPerson | undefined = person(merged.other, self, performers);
  if (merged.other !== undefined && other === undefined) return null;
  const rawSide: unknown = merged.hand ?? merged.side;
  const hand: AutoMovieHumanSide | undefined =
    rawSide === "left" || rawSide === "right" ? rawSide : undefined;
  const contacts: IHandContact[] = [
    { target, ...(hand === undefined ? {} : { side: hand }), effector },
    ...(other === undefined
      ? []
      : [{ target: other, ...(hand === undefined ? {} : { side: opposite(hand) }), effector }]),
  ];
  return {
    target,
    ...(other === undefined ? {} : { other }),
    ...(hand === undefined ? {} : { hand }),
    effector,
    contacts,
    kind: (merged.kind as IAutoMovieMotionHumanTouchForm.Kind | undefined) ?? "pat",
  };
}

/** A target on another performer's region, in migrated `{ type: "site", entity, site }` or legacy `{ kind: "person", subject, region }` form. */
function person(
  target: unknown,
  self: string,
  performers: ReadonlySet<string>,
): IAutoMovieMotionTargetPerson | undefined {
  if (typeof target !== "object" || target === null) return undefined;
  const record = target as Record<string, unknown>;
  if (
    record.type === "site" &&
    typeof record.entity === "string" &&
    record.entity !== self &&
    performers.has(record.entity) &&
    typeof record.site === "string"
  ) {
    return {
      kind: "person",
      subject: record.entity,
      region: record.site as AutoMovieHumanoidRegion,
    };
  }
  const { kind, subject, region } = record;
  return kind === "person" && typeof subject === "string" && subject !== self && typeof region === "string"
    ? (target as IAutoMovieMotionTargetPerson)
    : undefined;
}

/** The touched body's region site, if the body names the region. */
function regionOf(
  composition: IPlaygroundComposition,
  target: IAutoMovieMotionTargetPerson,
): ReturnType<typeof readPerformance.prepareBoneSite> | undefined {
  const body = readPerformance.bodyOf(composition, target.subject);
  try {
    return readPerformance.prepareBoneSite(body, target.region, target.subject);
  } catch {
    return undefined;
  }
}

/** The rig bones that place one hand's surfaces. */
function digits(body: string, subject: string, side: AutoMovieHumanSide): ReadonlySet<AutoMovieHumanoidBone> {
  return new Set<AutoMovieHumanoidBone>(
    readPerformance.skeleton(body, subject).bones
      .map(({ bone }): AutoMovieHumanoidBone => bone)
      .filter((bone: AutoMovieHumanoidBone): boolean => bone.startsWith(side) && DIGITS.test(bone)),
  );
}

/** The surface of a hand part nearest a region point, on one pose. */
function effectorOf(body: string, subject: string, side: AutoMovieHumanSide, part: IPart): Effector {
  const readers = part.surfaces.map((surface: IAutoMovieMotionHumanHand.Surface) =>
    readPerformance.prepareBoneSite(body, AutoMovieMotionHumanHandFrame.site(side, surface), subject),
  );
  return (bones: IAutoMovieResolvedBones, toward: IAutoMovieVector3): IAutoMovieVector3 => {
    let best: IAutoMovieVector3 | undefined;
    let least: number = Number.POSITIVE_INFINITY;
    for (const reader of readers) {
      const point: IAutoMovieVector3 = reader.at(bones).point;
      const distance: number = AutoMovieGeometryVector3.distance(point, toward);
      if (distance < least) {
        least = distance;
        best = point;
      }
    }
    return best!;
  };
}

/** The hand whose part lies nearer the region at an instant, on the performance. */
function nearer(
  composition: IPlaygroundComposition,
  performed: Source,
  effectors: Readonly<Record<AutoMovieHumanSide, Effector>>,
  subject: string,
  target: IAutoMovieMotionTargetPerson,
  time: number,
): AutoMovieHumanSide {
  const targetRegion = regionOf(composition, target);
  if (targetRegion === undefined) return "right";
  const targetBones = performed(target.subject, new Set<AutoMovieHumanoidBone>([targetRegion.site.bone]))(time);
  const at: IAutoMovieVector3 = targetRegion.at(targetBones).point;
  const pose: IAutoMovieResolvedBones = performed(subject, new Set<AutoMovieHumanoidBone>())(time);
  return AutoMovieGeometryVector3.distance(effectors.left(pose, at), at) <
    AutoMovieGeometryVector3.distance(effectors.right(pose, at), at)
    ? "left"
    : "right";
}

/** The other hand. */
function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/** Metres as millimetres to a tenth. */
function millimetres(metres: number): string {
  return (metres * 1000).toFixed(1);
}
