import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieActingRhythmError,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieValidation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanAuditLattice } from "../motion-audit-timing/prepareHumanAuditLattice";
import { FORWARD } from "../reference-frames/FORWARD";
import type { IMeasuredFocusSpan } from "./IMeasuredFocusSpan";
import type { IMeasuredRhythmSpan } from "./IMeasuredRhythmSpan";

/** Sample authored beats and pose continuity once in film order. */
export function readHumanActingRhythm(
  performance: IAutoMovieMotionHumanVerdicts.IActingRhythmView,
  options: IAutoMovieMotionHumanVerdicts.IActingRhythmOptions,
  start: number = 0,
): IAutoMovieValidation<
  IAutoMovieMotionHumanVerdicts.IActingRhythmReport,
  IAutoMovieActingRhythmError,
  IAutoMovieMotionHumanVerdicts.IActingRhythmReport
> {
  const rate: number = AutoMovieMotionHumanRefusal.Bound.above(
    "rate", options.rate ?? 24, 0, "frames/s",
  );
  const lattice = prepareHumanAuditLattice(0, performance.end - start, rate);
  // Review limits specified by the staging campaign, in metres and seconds.
  const stopSpeed: number = 0.03;
  const burstLength: number = 1.5;
  const frozenLength: number = 1;
  const freezeSpeed: number = Math.PI / 180;
  const pitch: number = Math.sin(Math.PI / 9);
  const attention: number = Math.cos(Math.PI / 3);
  const warnings: IAutoMovieActingRhythmError[] = [];
  const subjects: string[] = [];
  for (const { subject } of performance.performers) {
    subjects.push(subject);
    const bones: (t: number) => IAutoMovieResolvedBones =
      performance.bones(subject);
    const segments: readonly IAutoMovieMotionHumanVerdicts.ISegment[] =
      performance.segments(subject);
    const holds: readonly IAutoMovieMotionHumanVerdicts.IActingSpan[] =
      (options.holds ?? []).filter((span) => span.subject === subject)
        .sort((a, b) => a.start - b.start);
    const focus: readonly IAutoMovieMotionHumanVerdicts.IActingFocus[] =
      (options.focus ?? []).filter((span) => span.subject === subject)
        .sort((a, b) => a.start - b.start);
    let holdIndex: number = 0;
    let focusIndex: number = 0;
    let segmentIndex: number = 0;
    let previous: IAutoMovieResolvedBones = bones(start);
    let previousTime: number = start;
    let burst: number | undefined;
    let rest: number | undefined;
    let series: IMeasuredRhythmSpan | undefined;
    let shortStops: number = 0;
    let frozen: IMeasuredRhythmSpan | undefined;
    let away: IMeasuredFocusSpan | undefined;
    for (let i: number = 1; i < lattice.length; ++i) {
      const time: number = start + lattice.at(i);
      const shown: IAutoMovieResolvedBones = bones(time);
      const elapsed: number = time - previousTime;
      const middle: number = (previousTime + time) / 2;
      while (holds[holdIndex] !== undefined && holds[holdIndex]!.end <= middle)
        ++holdIndex;
      while (focus[focusIndex] !== undefined && focus[focusIndex]!.end <= previousTime)
        ++focusIndex;
      while (segments[segmentIndex] !== undefined && segments[segmentIndex]!.end <= middle)
        ++segmentIndex;
      const held: boolean = (holds[holdIndex]?.start ?? Infinity) <= middle;
      const root: IAutoMovieResolvedBone = shown[AutoMovieEngineBoneIndex.hips]!;
      const oldRoot: IAutoMovieResolvedBone = previous[AutoMovieEngineBoneIndex.hips]!;
      const speed: number =
        AutoMovieEngineVector3.distance(root.worldPosition, oldRoot.worldPosition) / elapsed;
      if (held) {
        closeStops();
        burst = undefined;
        rest = undefined;
      } else if (speed < stopSpeed) {
        if (burst !== undefined) {
          if (previousTime - burst < burstLength) {
            series ??= { start: burst, end: previousTime, value: speed, point: root.worldPosition };
            series.end = previousTime;
            series.value = speed;
            series.point = root.worldPosition;
            ++shortStops;
          } else closeStops();
          rest = previousTime;
          burst = undefined;
        }
        if (rest !== undefined && time - rest >= burstLength) closeStops();
      } else burst ??= previousTime;

      const chest: IAutoMovieResolvedBone | undefined =
        shown[AutoMovieEngineBoneIndex.upperChest] ??
        shown[AutoMovieEngineBoneIndex.chest];
      const oldChest: IAutoMovieResolvedBone | undefined =
        previous[AutoMovieEngineBoneIndex.upperChest] ??
        previous[AutoMovieEngineBoneIndex.chest];
      const forward: IAutoMovieVector3 | undefined =
        chest === undefined
          ? undefined
          : AutoMovieEngineQuaternion.rotateVector(chest.worldRotation, FORWARD);
      const segment: IAutoMovieMotionHumanVerdicts.ISegment | undefined =
        segments[segmentIndex];
      const active: readonly IAutoMovieMotionHumanPreparedContact[] =
        segment === undefined || segment.entryTime > middle
          ? []
          : segment.motion.contacts.filter((contact): boolean => {
              const share: number = (middle - segment.offset) / segment.motion.end;
              return contact.start <= share && share < contact.end;
            });
      const angularStep: number = elapsed * freezeSpeed;
      const raised: boolean = (["left", "right"] as const).some((side): boolean =>
        raisedStill(shown, previous, side, angularStep) &&
        !active.some((contact): boolean => supportsArm(contact, side)),
      );
      const leaned: boolean =
        forward !== undefined && oldChest !== undefined && chest !== undefined &&
        Math.abs(forward.y) > pitch &&
        AutoMovieEngineQuaternion.angle(chest.worldRotation, oldChest.worldRotation) < angularStep &&
        !active.some((contact): boolean => bearsWeight(contact) &&
          (contact.part === "back" || contact.part === "chest"));
      if (!held && (raised || leaned)) {
        frozen ??= { start: previousTime, end: time, value: 0, point: root.worldPosition };
        frozen.end = time;
        frozen.value = time - frozen.start;
        frozen.point = root.worldPosition;
      } else closeHold();

      for (let watch = focus[focusIndex]; watch !== undefined && watch.start < time;) {
        if (away !== undefined && away.focus !== watch) closeFocus();
        const begin: number = Math.max(previousTime, watch.start);
        const end: number = Math.min(time, watch.end);
        if (begin < end) {
          // The interaction owns its half-open interval even when its end
          // falls inside a displayed frame or a new pose starts at the cut.
          const sample: number = end === watch.end
            ? AutoMovieEngineMath.adjacentFloat64(end, false)
            : time;
          const frame: IAutoMovieResolvedBones = sample === time ? shown : bones(sample);
          readFocus(watch, begin, end, sample, frame);
        }
        if (watch.end > time) break;
        closeFocus();
        watch = focus[++focusIndex];
      }
      previousTime = time;
      previous = shown;
    }
    closeStops();
    closeHold();
    closeFocus();

    function readFocus(
      watch: IAutoMovieMotionHumanVerdicts.IActingFocus,
      begin: number,
      end: number,
      sample: number,
      frame: IAutoMovieResolvedBones,
    ): void {
      const chest: IAutoMovieResolvedBone | undefined =
        frame[AutoMovieEngineBoneIndex.upperChest] ??
        frame[AutoMovieEngineBoneIndex.chest];
      const head: IAutoMovieResolvedBone | undefined =
        frame[AutoMovieEngineBoneIndex.head];
      if (chest === undefined || head === undefined) return closeFocus();
      const target: IAutoMovieVector3 = watch.point(sample);
      const agreement: number = Math.max(
        facing(
          AutoMovieEngineQuaternion.rotateVector(chest.worldRotation, FORWARD),
          AutoMovieEngineVector3.subtract(target, chest.worldPosition),
        ),
        facing(
          AutoMovieEngineQuaternion.rotateVector(head.worldRotation, FORWARD),
          AutoMovieEngineVector3.subtract(target, head.worldPosition),
        ),
      );
      if (agreement >= attention) return closeFocus();
      const separation: number = Math.acos(Math.max(-1, agreement)) * 180 / Math.PI;
      away ??= { focus: watch, start: begin, end, value: separation, point: head.worldPosition };
      away.end = end;
      away.value = Math.max(away.value, separation);
      away.point = head.worldPosition;
    }

    function closeStops(): void {
      if (series !== undefined && shortStops >= 2)
        warn("stop-start", series,
          "full stops interrupt short successive moves",
          "carry the approach across the cut or mark an intentional beat");
      series = undefined;
      shortStops = 0;
    }

    function closeHold(): void {
      if (frozen !== undefined && frozen.value > frozenLength)
        warn("frozen-hold", frozen,
          "an unsupported raised arm or tilted chest holds without visible motion",
          "let the limb settle or give the hold moving support");
      frozen = undefined;
    }

    function closeFocus(): void {
      if (away !== undefined)
        warn("facing-drift", away,
          "the head and chest both face away from the interaction's focus",
          "track the interaction target with the head and chest");
      away = undefined;
    }

    function warn(
      kind: IAutoMovieActingRhythmError["kind"],
      { start, end, value, point }: IMeasuredRhythmSpan,
      reason: string,
      fix: string,
    ): void {
      warnings.push({
        domain: "rhythm",
        kind,
        severity: "warning",
        path: subject,
        value,
        expected: fix,
        reason,
        fix,
        span: [start, end],
        location: { subject, filmTime: end, point },
      });
    }
  }
  return {
    success: true,
    data: { subjects, end: performance.end },
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

/** The angle from a displayed forward axis to a noncoincident focus. */
function facing(forward: IAutoMovieVector3, delta: IAutoMovieVector3): number {
  const distance: number = Math.hypot(delta.x, delta.y, delta.z);
  return distance === 0 ? 1 : AutoMovieEngineVector3.dot(forward, delta) / distance;
}

/** The active contact carries part of the performer's body. */
function bearsWeight(contact: IAutoMovieMotionHumanPreparedContact): boolean {
  return contact.load !== undefined
    ? contact.load > 0
    : contact.kind !== "grip" && contact.kind !== "strike";
}

/** The active contact bears this arm or holds an object in its hand. */
function supportsArm(contact: IAutoMovieMotionHumanPreparedContact, side: AutoMovieHumanSide): boolean {
  return (contact.part === `${side}Hand` && contact.kind === "grip" &&
      contact.support.kind === "prop" && contact.support.carries !== false) ||
    ((contact.part === `${side}Hand` || contact.part === `${side}LowerArm` ||
      contact.part === `${side}UpperArm`) && bearsWeight(contact));
}

/** Compare an elevated arm's displayed joint attitudes across the interval. */
function raisedStill(
  shown: IAutoMovieResolvedBones,
  previous: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
  angularStep: number,
): boolean {
  const hand = shown[AutoMovieEngineBoneIndex[`${side}Hand`]];
  const shoulder = shown[AutoMovieEngineBoneIndex[`${side}UpperArm`]];
  if (hand === undefined || shoulder === undefined || hand.worldPosition.y <= shoulder.worldPosition.y)
    return false;
  return (["UpperArm", "LowerArm", "Hand"] as const).every((part): boolean => {
    const index: number = AutoMovieEngineBoneIndex[`${side}${part}`];
    const from: IAutoMovieResolvedBone | undefined = previous[index];
    const to: IAutoMovieResolvedBone | undefined = shown[index];
    return from !== undefined && to !== undefined &&
      AutoMovieEngineQuaternion.angle(from.worldRotation, to.worldRotation) < angularStep;
  });
}
