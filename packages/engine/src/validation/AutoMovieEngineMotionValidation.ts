import {
  IAutoMovieClip,
  IAutoMovieCompiledFormation,
  IAutoMovieCompiledFormationHero,
  IAutoMovieDiagnostic,
  IAutoMovieFormationSlotMotion,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieShotParticipant,
  IAutoMovieSkeleton,
  IAutoMovieValidation,
  type IAutoMovieClipChannelGate,
  type IAutoMovieClipShapeFault,
  type IAutoMovieClipTrackShapeFaults,
  type IAutoMovieConstraintViolation,
  type IAutoMovieContinuityTolerances,
  type IAutoMovieShotContract,
  type IAutoMovieTrack,
  type IAutoMovieValidateContinuity,
  type IAutoMovieValidateFormationSlotMotions,
  type IAutoMovieValidateMotion,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineValidation } from "./AutoMovieEngineValidation";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";
import { FORMATION_SLOT_EXCEPTION_LIMIT } from "../internal/motion-validation/FORMATION_SLOT_EXCEPTION_LIMIT";
import { channelValueWidth } from "../internal/motion-validation/channelValueWidth";
import { checkAngularSpeed } from "../internal/motion-validation/checkAngularSpeed";
import { compareContinuityBoundary } from "../internal/motion-validation/compareContinuityBoundary";
import { engineDiagnostic } from "../internal/motion-validation/engineDiagnostic";
import { pushViolation } from "../internal/validation-shared/pushViolation";
import { readContinuityTolerances } from "../internal/motion-validation/readContinuityTolerances";
import { validateExpression } from "../internal/validation-shared/validateExpression";
import { validateHonorableChannel } from "../internal/motion-validation/validateHonorableChannel";
import { validateKeyframeBezier } from "../internal/motion-validation/validateKeyframeBezier";
import { prepareValidatePose } from "../internal/pose-admission/prepareValidatePose";

/** Validate motions, clips, continuity and formation slot motions. */
export namespace AutoMovieEngineMotionValidation {
  /**
   * Admit the motion's skeleton, positive duration, ordered in-range times,
   * bezier controls, frame pose/expression and adjacent-axis speed.
   */
  export function validateMotion(
    props: IAutoMovieValidateMotion.IProps,
  ): IAutoMovieValidation {
    const path: string = "$input";
    const collector: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const {
      motion,
      skeleton,
    }: { motion: IAutoMovieMotion; skeleton: IAutoMovieSkeleton } = props;

    if (motion.skeleton !== skeleton.id)
      collector.push(
        "type",
        `${path}.skeleton`,
        `motion skeleton "${motion.skeleton}" does not match target skeleton "${skeleton.id}"`,
        motion.skeleton,
      );
    if (motion.duration <= 0)
      collector.push(
        "temporal",
        `${path}.duration`,
        `motion duration must be > 0 seconds, but was ${motion.duration}`,
        motion.duration,
      );
    if (motion.keyframes.length < 2)
      collector.push(
        "temporal",
        `${path}.keyframes`,
        `motion must have at least two keyframes, but had ${motion.keyframes.length}`,
        motion.keyframes.length,
      );

    let validateKeyframePose: ReturnType<typeof prepareValidatePose> | undefined;
    let previousTime: number = -Infinity;
    motion.keyframes.forEach((kf: IAutoMovieKeyframe, i: number): void => {
      const kp: string = `${path}.keyframes[${i}]`;
      if (kf.time < 0 || kf.time > motion.duration)
        collector.push(
          "temporal",
          `${kp}.time`,
          `keyframe time must be within [0, ${motion.duration}]s, but was ${kf.time}`,
          kf.time,
        );
      if (kf.time <= previousTime)
        collector.push(
          "temporal",
          `${kp}.time`,
          `keyframe times must strictly increase; ${kf.time} is not greater than the previous ${previousTime}`,
          kf.time,
        );
      validateKeyframeBezier(kf, kp, collector);

      validateKeyframePose ??= prepareValidatePose(skeleton);
      validateKeyframePose({ pose: kf.pose, path: `${kp}.pose`, collector });
      if (kf.expression !== null)
        validateExpression({
          expression: kf.expression,
          path: `${kp}.expression`,
          collector,
        });

      if (i > 0) checkAngularSpeed(motion, i, kp, collector);
      previousTime = kf.time;
    });

    return collector.toValidation();
  }

  /**
   * Compare every prior-end actor to the incoming opening for missing presence,
   * Euclidean drift, facing angle and persistent mount changes.
   */
  export function validateContinuity(
    props: IAutoMovieValidateContinuity.IProps,
  ): IAutoMovieValidation {
    const collector: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    const tolerances: IAutoMovieContinuityTolerances | null =
      readContinuityTolerances(
        props.positionTolerance,
        props.facingToleranceDeg,
        "$input",
        collector,
      );
    if (tolerances === null) return collector.toValidation();
    compareContinuityBoundary(
      props.previous,
      props.opening,
      "$input",
      tolerances,
      collector,
    );
    return collector.toValidation();
  }

  /**
   * Admit clip duration, track uniqueness, channel addressing and shared
   * sampler track-shape faults.
   */
  export function validateClipArtifact(
    clip: IAutoMovieClip,
    path: string,
    violations: IAutoMovieConstraintViolation[],
    channelGate: IAutoMovieClipChannelGate = validateHonorableChannel,
  ): void {
    AutoMovieEngineValidation.validateRange(
      clip.duration,
      `${path}.duration`,
      0,
      Infinity,
      "clip duration",
      violations,
      false,
    );
    AutoMovieEngineValidation.validateUniqueBy(
      clip.tracks.map(
        (
          track: IAutoMovieTrack,
          index: number,
        ): { id: string; path: string } => ({
          id: `${track.channel.kind}:${JSON.stringify(track.channel)}`,
          path: `${path}.tracks[${index}].channel`,
        }),
      ),
      "clip track channel",
      violations,
    );
    clip.tracks.forEach((track: IAutoMovieTrack, i: number): void => {
      const trackPath: string = `${path}.tracks[${i}]`;
      channelGate(track.channel, `${trackPath}.channel`, violations);
      for (const fault of clipTrackShapeFaults(track, clip.duration))
        pushViolation(
          violations,
          fault.kind,
          `${trackPath}.${fault.field}`,
          `track ${fault.message}`,
          fault.value,
        );
    });
  }

  /** Accumulate ordered keyframe-clock, finite-value and stride faults. */
  export function clipTrackShapeFaults(
    track: IAutoMovieClipTrackShapeFaults.ITrack,
    duration: number,
  ): IAutoMovieClipShapeFault[] {
    const faults: IAutoMovieClipShapeFault[] = [];
    const { times, values, interpolation, channel }: typeof track = track;

    if (times.length === 0)
      faults.push({
        kind: "type",
        field: "times",
        message: "must have keyframes to sample",
        value: times,
      });
    if (values.length === 0)
      faults.push({
        kind: "type",
        field: "values",
        message: "values must not be empty",
        value: values,
      });

    // The clock, per keyframe. The sampler checks only the FIRST time's sign and
    // the LAST time against the duration, which is equivalent once the times are
    // strictly increasing; checking every entry says which one is wrong when they
    // are not, and refuses nothing an increasing list would have passed.
    const bounded: number | null = duration > 0 ? duration : null;
    const timeCount: number = times.length;
    for (let i: number = 0; i < timeCount; ++i) {
      const time: number = times[i]!;
      if (time < 0)
        faults.push({
          kind: "temporal",
          field: `times[${i}]`,
          message: `keyframe times must be non-negative, but times[${i}] was ${time}`,
          value: time,
        });
      else if (bounded !== null && time > bounded)
        faults.push({
          kind: "temporal",
          field: `times[${i}]`,
          message: `keyframe times must be within clip duration ${bounded}, but times[${i}] was ${time}`,
          value: time,
        });
    }

    let previous: number | null = null;
    for (let i: number = 0; i < timeCount; ++i) {
      const time: number = times[i]!;
      if (previous !== null && time <= previous)
        faults.push({
          kind: "temporal",
          field: `times[${i}]`,
          message: `keyframe times must be strictly increasing; ${time} is not greater than ${previous}`,
          value: time,
        });
      previous = time;
    }

    // The stride the sampler slices each keyframe's value by. Everything below it
    // is arithmetic on that stride, so a stride that is not a whole number ends
    // the analysis: the widths it would imply are meaningless.
    if (times.length === 0 || values.length === 0) return faults;
    const cubic: boolean = interpolation === "cubicspline";
    const expected: number | undefined = channelValueWidth(channel);
    // What ONE keyframe occupies on this channel: its width, tripled for
    // `cubicspline`, which stores in-tangent / value / out-tangent per keyframe.
    // `undefined` for a `weights` channel, whose width is the model's morph
    // target count and therefore not the track's to state.
    function perKeyframe(channelWidth: number): number {
      return cubic ? channelWidth * 3 : channelWidth;
    }
    // Every number this fault judges rides the message (#1362): the width
    // belongs HERE rather than one check later, because the width arithmetic
    // below is meaningless on a fractional stride, so continuing would report a
    // computed width that is not a real one.
    if (values.length % times.length !== 0) {
      faults.push({
        kind: "type",
        field: "values",
        message:
          `values length must divide evenly by keyframe count ${times.length}, but ${values.length} does not` +
          (expected === undefined
            ? ""
            : `; this channel carries ${perKeyframe(expected)} per keyframe, so values must hold ${perKeyframe(expected) * times.length}`),
        // The LENGTH, not the array: a dense track echoed hundreds of floats back
        // into the client's context to say nothing the message did not.
        value: values.length,
      });
      return faults;
    }
    const stride: number = values.length / times.length;
    if (cubic && stride % 3 !== 0) {
      faults.push({
        kind: "type",
        field: "values",
        message: `cubicspline stride must be divisible by 3, but ${values.length} values / ${times.length} times gives ${stride}`,
        value: values.length,
      });
      return faults;
    }
    const width: number = cubic ? stride / 3 : stride;
    if (expected !== undefined && width !== expected)
      faults.push({
        kind: "type",
        field: "values",
        message: `value width must be ${expected}, but was ${width}; ${values.length} values / ${times.length} times must be ${perKeyframe(expected) * times.length}`,
        value: values.length,
      });
    return faults;
  }

  /**
   * Check sparse motion cues for members of participating compiled formations.
   *
   * Each cue lists one or more unique, nonnegative safe integer slot ordinals
   * below the formation count. Promoted slots use their actor's motion channel.
   * A malformed list produces one diagnostic at its slots path alongside any
   * independent findings for the cue.
   */
  export function validateAutoMovieFormationSlotMotions(
    contract: Pick<
      IAutoMovieShotContract,
      "id" | "participants" | "durationSeconds"
    >,
    value: IAutoMovieValidateFormationSlotMotions.IValue,
  ): IAutoMovieDiagnostic[] {
    const diagnostics: IAutoMovieDiagnostic[] = [];
    function fail(field: string, expectation: string): void {
      diagnostics.push(engineDiagnostic(contract.id, field, expectation));
    }
    const cues: readonly IAutoMovieFormationSlotMotion[] =
      value.formationSlotMotions;
    if (cues.length > 256)
      fail(
        "formationSlotMotions",
        "must contain at most 256 sparse per-member cues",
      );
    const named: number = cues.reduce(
      (sum: number, cue: IAutoMovieFormationSlotMotion): number =>
        sum + cue.slots.length,
      0,
    );
    if (named > FORMATION_SLOT_EXCEPTION_LIMIT)
      fail(
        "formationSlotMotions",
        `must single out at most ${FORMATION_SLOT_EXCEPTION_LIMIT} members in one shot rather than author a curve per member`,
      );
    const ids: Set<string> = new Set<string>();
    const participating: Set<string> = new Set(
      contract.participants.flatMap(
        (participant: IAutoMovieShotParticipant): string[] =>
          participant.kind === "formation" ? [participant.id] : [],
      ),
    );
    const compiledById: Map<
      string,
      Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">
    > = new Map(
      value.formations.map(
        (
          formation: Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">,
        ): [
          string,
          Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">,
        ] => [formation.id, formation],
      ),
    );
    // Keyed by formation and then by slot rather than by formation alone, because
    // two members of one crowd doing different things at the same second is the
    // whole point of the channel. One member doing two things at once is not.
    // Nested rather than joined into one string key, because a formation id is
    // author-chosen text and any separator picked to join them is one an id may
    // legitimately contain.
    const priorBySlot: Map<
      string,
      Map<number, IAutoMovieFormationSlotMotion>
    > = new Map<string, Map<number, IAutoMovieFormationSlotMotion>>();
    for (const cue of [...cues].sort(
      (
        left: IAutoMovieFormationSlotMotion,
        right: IAutoMovieFormationSlotMotion,
      ): number =>
        AutoMovieEngineText.compareCodeUnits(left.formation, right.formation) ||
        left.start - right.start ||
        AutoMovieEngineText.compareCodeUnits(left.id, right.id),
    )) {
      if (ids.has(cue.id))
        fail(
          `formationSlotMotion:${cue.id || "(blank)"}`,
          "must have one id unique inside the shot",
        );
      ids.add(cue.id);
      const compiled:
        | Pick<IAutoMovieCompiledFormation, "id" | "count" | "heroes">
        | undefined = compiledById.get(cue.formation);
      if (participating.has(cue.formation) === false || compiled === undefined)
        fail(
          `formationSlotMotion:${cue.id}.formation`,
          `must reference participating compiled formation "${cue.formation}"`,
        );
      if (
        cue.start < 0 ||
        cue.end <= cue.start ||
        cue.end > contract.durationSeconds
      )
        fail(
          `formationSlotMotion:${cue.id}.time`,
          `must be one positive interval inside 0..${contract.durationSeconds}s`,
        );
      const slots: Set<number> = new Set(cue.slots);
      let validSlots: boolean = slots.size > 0 && slots.size === cue.slots.length;
      for (const slot of slots)
        if (slot < 0 || (compiled !== undefined && slot >= compiled.count)) {
          validSlots = false;
          break;
        }
      if (!validSlots)
        fail(
          `formationSlotMotion:${cue.id}.slots`,
          `must name at least one unique slot inside 0..${(compiled?.count ?? 0) - 1}`,
        );
      // A promoted hero is already an explicit scene node with a full authoring
      // surface of its own. Letting this channel move one too would give a member
      // two owners writing the same transform, and the frame would show whichever
      // wrote last.
      const heroes: IAutoMovieCompiledFormationHero[] = (
        compiled?.heroes ?? []
      ).filter((hero: IAutoMovieCompiledFormationHero): boolean =>
        slots.has(hero.slot),
      );
      if (heroes.length !== 0)
        fail(
          `formationSlotMotion:${cue.id}.slots`,
          `must not name slots promoted to named actors (${heroes
            .map(
              (hero: IAutoMovieCompiledFormationHero): string =>
                `${hero.slot} is "${hero.actor}"`,
            )
            .join(", ")}); author those on the actor instead`,
        );
      for (const [name, state] of [
        ["from", cue.from],
        ["to", cue.to],
      ] as const) {
        if (
          [state.offset.x, state.offset.y, state.offset.z].some(
            (number: number): boolean => Math.abs(number) > 1_000_000_000,
          ) ||
          Math.abs(state.facingOffsetDeg) > 360_000
        )
          fail(
            `formationSlotMotion:${cue.id}.${name}`,
            "must keep offset inside +/-1000000000m and facing inside +/-360000 degrees",
          );
      }
      if (!validSlots) continue;
      const priorSlots: Map<number, IAutoMovieFormationSlotMotion> =
        priorBySlot.get(cue.formation) ??
        new Map<number, IAutoMovieFormationSlotMotion>();
      priorBySlot.set(cue.formation, priorSlots);
      for (const slot of slots) {
        const prior: IAutoMovieFormationSlotMotion | undefined =
          priorSlots.get(slot);
        if (prior !== undefined && prior !== cue && cue.start < prior.end)
          fail(
            `formationSlotMotion:${cue.id}.start`,
            `must not overlap prior cue "${prior.id}" on slot ${slot} ending at ${prior.end}s`,
          );
        priorSlots.set(slot, cue);
      }
    }
    return diagnostics;
  }
}
