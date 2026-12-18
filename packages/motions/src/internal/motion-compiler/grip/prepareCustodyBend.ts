import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { readMotionHumanHeld } from "../../compose/readMotionHumanHeld";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { humanHeldHold } from "../../held-prop/humanHeldHold";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { humanCustodyGrip } from "../../prop-custody/humanCustodyGrip";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { ZERO } from "../../reference-frames/ZERO";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanPostureLinkFrame } from "../../reference-frames/prepareHumanPostureLinkFrame";
import { prepareLiveHumanFrame } from "../../reference-frames/prepareLiveHumanFrame";
import { readAdmittedHumanPosture } from "../../reference-frames/readAdmittedHumanPosture";
import type { IPoleBend } from "./IPoleBend";
import { preparePoleBend } from "./preparePoleBend";

/** One second of the bend and the travel of every hinge there. */
interface IBendKey {
  time: number;
  travel: readonly number[];
}

/** How often a span between two keys is halved before it is refused. */
const DEPTH: number = 12;

/**
 * Bend a held, hinged pole between its planted tip and the top hand.
 *
 * The hand and the plant give the distance the pole has to span at every
 * second. The bend service turns each distance into hinge travels, and keys are
 * added until the travels between them keep the tip on its plant within half
 * the film's site tolerance. The prop turns in the hand so that its tip meets
 * the plant.
 *
 * @param context The performer, whose hand enters holding the pole, and the
 *   parts prepared beneath the operation.
 * @param phases The clock that names the bend's instants.
 * @param props The pole, where its tip is planted, the top hand and the window.
 * @param path The operand's address, for the findings.
 * @returns The hinge drives and the pole's place in the hand. It refuses an
 *   empty window, a pole without hinges below the grip, and a plant farther
 *   from the hand or nearer to it than the pole spans.
 */
export function prepareCustodyBend<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: Omit<IAutoMovieMotionHumanCustody.IBend<Instant>, "phases">,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { side, prop } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (end <= start)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.end`,
      value: end,
      performer: context.subject,
      reason: "a pole bend needs a positive window",
      fix: "end the bend after its start",
    }, context.offset + end);
  const bound: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, prop, start);
  if (!bound.success) return bound;
  const reader: IAutoMovieMotionHumanPropReader = bound.value;
  const holding: ReturnType<typeof readMotionHumanHeld> = readMotionHumanHeld(
    { ...context, prop: (): IAutoMovieMotionHumanPropReader => reader },
    side,
    prop,
  );
  if (!holding.success) return holding;
  const held: IAutoMovieMotionHumanHeld.IHeld = holding.value;
  const bending: ReturnType<typeof preparePoleBend> = preparePoleBend(
    reader.prop,
    AutoMovieCoreRigidTransform.prepareLocalPoint(held.frame)(ZERO),
    path,
    context.offset + start,
  );
  if (!bending.success) return bending;
  const bend: IPoleBend = bending.value;

  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context);
  const wrist: ReturnType<typeof prepareHumanPostureLinkFrame> =
    prepareHumanPostureLinkFrame(context.body, `${side}Hand`);
  const socket: IAutoMovieVector3 =
    humanHandPrepareOffset(context.body, side, "grip")().point;
  const plant: ReturnType<typeof prepareLiveHumanFrame> =
    prepareLiveHumanFrame(context, props.plant);
  /** The top hand's grip frame in a posture. */
  function grip(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform {
    const frame: IAutoMovieRigidTransform = wrist(posture);
    return {
      position: AutoMovieCoreRigidTransform.preparePoint(frame)(socket),
      rotation: frame.rotation,
    };
  }

  const warnings: IAutoMovieMotionError[] = [...(holding.warnings ?? [])];
  /** Keep a reading's warnings with the bend's own. */
  function take<Result extends IAutoMovieResult<unknown, IAutoMovieMotionError>>(
    result: Result,
  ): Result {
    warnings.push(...(result.warnings ?? []));
    return result;
  }

  /** The distance the pole spans at a second. */
  function chord(
    time: number,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    const lower: ReturnType<typeof observe> = take(observe(time));
    if (!lower.success) return lower;
    const planted: ReturnType<typeof plant.at> = take(
      plant.at((): IAutoMovieMotionHumanPosture => lower.value, time),
    );
    if (!planted.success) return { ...planted, value: null };
    return {
      success: true,
      value: AutoMovieCoreVector3.distance(
        planted.value.position,
        grip(lower.value).position,
      ),
    };
  }

  function key(
    time: number,
    span: number,
  ): IAutoMovieResult<IBendKey, IAutoMovieMotionError, null> {
    const travel: ReturnType<IPoleBend["fit"]> =
      take(bend.fit(span, context.offset + time));
    return travel.success
      ? { success: true, value: { time, travel: travel.value } }
      : travel;
  }

  /** Halve a span until the travels between its keys keep the tip planted. */
  function refine(
    first: IBendKey,
    last: IBendKey,
    depth: number,
  ): IAutoMovieResult<readonly IBendKey[], IAutoMovieMotionError, null> {
    const time: number = (first.time + last.time) / 2;
    const span: ReturnType<typeof chord> = chord(time);
    if (!span.success) return span;
    const tip: ReturnType<IPoleBend["tip"]> = take(bend.tip(
      first.travel.map((value: number, i: number): number =>
        (value + last.travel[i]!) / 2),
      context.offset + time,
    ));
    if (!tip.success) return tip;
    const shown: number = AutoMovieCoreVector3.distance(
      tip.value,
      AutoMovieCoreRigidTransform.prepareLocalPoint(held.frame)(ZERO),
    );
    if (Math.abs(shown - span.value) <= AutoMovieCoreFilmTolerance.SITE / 2)
      return { success: true, value: [first] };
    if (depth === DEPTH)
      return refuseHumanMotion({
        kind: "reach",
        axis: `${path}.props.plant`,
        value: span.value,
        performer: context.subject,
        reason: `the hand moves too fast at ${time} s for the pole to stay on its plant`,
        fix: "slow the top hand or the plant over the bend",
      }, context.offset + time);
    const middle: ReturnType<typeof key> = key(time, span.value);
    if (!middle.success) return middle;
    const earlier: ReturnType<typeof refine> =
      refine(first, middle.value, depth + 1);
    if (!earlier.success) return earlier;
    const later: ReturnType<typeof refine> =
      refine(middle.value, last, depth + 1);
    return later.success
      ? { success: true, value: [...earlier.value, ...later.value] }
      : later;
  }

  const fitted: IBendKey[] = [];
  for (const time of prepareBendTimes(context, phases, start, end)) {
    const span: ReturnType<typeof chord> = chord(time);
    if (!span.success) return { ...span, warnings };
    const found: ReturnType<typeof key> = key(time, span.value);
    if (!found.success) return { ...found, warnings };
    fitted.push(found.value);
  }
  const keys: IBendKey[] = [];
  for (let i: number = 0; i + 1 < fitted.length; ++i) {
    const span: ReturnType<typeof refine> =
      refine(fitted[i]!, fitted[i + 1]!, 0);
    if (!span.success) return { ...span, warnings };
    keys.push(...span.value);
  }
  keys.push(fitted.at(-1)!);

  const knots: readonly number[] = keys.map(({ time }: IBendKey): number => time);
  const after: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      knots.length,
      (index: number): number => knots[index]!,
    );
  const drives: IAutoMovieMotionHumanPreparedDrive[] = bend.hinges.map(
    (articulation: string, hinge: number): IAutoMovieMotionHumanPreparedDrive => ({
      prop,
      articulation,
      travel: {
        times: knots,
        width: 1,
        degree: 1,
        coefficients: keys.slice(0, -1).flatMap(
          ({ time, travel }: IBendKey, i: number): [number, number] => {
            const next: IBendKey = keys[i + 1]!;
            const value: number = travel[hinge]!;
            return [value, (next.travel[hinge]! - value) / (next.time - time)];
          },
        ),
      },
    }),
  );

  const beneath: ReturnType<typeof readAdmittedHumanPosture> =
    readAdmittedHumanPosture(observe);
  const unseat: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.inverse(held.frame);
  const top: IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.prepareLocalPoint(held.frame)(ZERO);
  /** The pole's displacement in the hand that puts its tip on the plant. */
  function inHand(
    ratio: number,
    shown?: IAutoMovieRigidTransform,
    shownAt?: (t: number) => IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const t: number = ratio * phases.end;
    if (t < start) return ORIGIN;
    const time: number = Math.min(end, t);
    const hand: IAutoMovieRigidTransform =
      (t <= end ? shown : shownAt?.(context.offset + end)) ??
      grip(beneath(time));
    const planted: IAutoMovieVector3 = plant.pose(beneath, time).position;
    const i: number = Math.min(keys.length - 2, after(time) - 1);
    const tip: ReturnType<IPoleBend["tip"]> = bend.tip(
      drives.map(({ travel }: IAutoMovieMotionHumanPreparedDrive): number =>
        travel.coefficients[2 * i]! +
        (time - knots[i]!) * travel.coefficients[2 * i + 1]!),
      context.offset + time,
    );
    if (!tip.success)
      throw new Error("Playback lost the admitted pole articulation.", {
        cause: tip,
      });
    const rest: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      hand.rotation,
      held.frame.rotation,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreMath.rotationBetween(
        AutoMovieCoreQuaternion.rotateVector(
          rest,
          AutoMovieCoreVector3.subtract(top, tip.value),
        ),
        AutoMovieCoreVector3.subtract(hand.position, planted),
      ),
      rest,
    );
    const position: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      planted,
      AutoMovieCoreQuaternion.rotateVector(rotation, tip.value),
    );
    return AutoMovieCoreRigidTransform.prepareCompose(
      AutoMovieCoreRigidTransform.prepareRelative(hand)({ position, rotation }),
    )(unseat);
  }

  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: prepareHumanPart({
      drives,
      contacts: [{ ...humanCustodyGrip(side, prop, 0, 1), inHand }],
      holds: [humanHeldHold(context, held)],
    }),
  };
}

/** The window's ends, the clock's instants in it and the keys beneath it. */
function prepareBendTimes<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  start: number,
  end: number,
): readonly number[] {
  const inside: readonly number[] = [
    ...phases.clock.instants.map(({ time }): number => time),
    ...(context.beneath ?? []).flatMap(({ tracks }) =>
      tracks.flatMap(readTrackTimes)),
  ].filter((time: number): boolean => start < time && time < end);
  return [...new Set([start, ...inside, end])].sort(
    (a: number, b: number): number => a - b,
  );
}

/** The seconds a track is keyed at. */
function readTrackTimes(
  track: IAutoMovieMotionHumanPreparedTrack,
): readonly number[] {
  switch (track.type) {
    case "root":
    case "limb":
    case "prop":
      return [...track.position.times, ...track.rotation.times];
    case "joint":
      return track.angles.times;
    case "aim":
    case "compression":
    case "goals":
    case "level":
    case "posture":
      return [track.start, track.end];
  }
}
