import {
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { HUMAN_BALANCE_RANGE } from "../../balance-authoring/HUMAN_BALANCE_RANGE";
import { HUMAN_BALANCE_TOLERANCE } from "../../balance-authoring/HUMAN_BALANCE_TOLERANCE";
import { preparePlacedHumanBalanceCentre } from "../../balance-authoring/preparePlacedHumanBalanceCentre";
import { prepareHumanTrunkBalance } from "../../body-kinematics/prepareHumanTrunkBalance";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { prepareReadHumanStanceObservation } from "../../foot-support/prepareReadHumanStanceObservation";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareSupportOffset } from "../../law/human-physics/prepareSupportOffset";
import { prepareHumanTimedInfluence } from "../../motion-influence/prepareHumanTimedInfluence";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../../prepared-tracks/prepareHumanChange";
import type { IInfluenceKeyTime } from "../../trunk-authoring/IInfluenceKeyTime";
import { influenceKeyTimes } from "../../trunk-authoring/influenceKeyTimes";
import { prepareInfluenceKeyWeight } from "../../trunk-authoring/prepareInfluenceKeyWeight";
import { readBalanceBound } from "./readBalanceBound";

/**
 * Keep the centre of mass over the bearing soles between two instants.
 *
 * A body stands while the vertical through its centre of mass meets its base of
 * support (Hof, Gazendam and Sinke 2005, J Biomech 38:1). The hips shift along
 * the heading, or the trunk pitches about the hips (Horak and Nashner 1986,
 * J Neurophysiol 55:1369), by the least amount that brings the centre onto the
 * soles. The feet stay planted.
 *
 * @param context The performer and the parts prepared beneath the correction.
 * @param phases The clock that names the window's instants.
 * @param props What shifts, how much of the shift applies, its ramps and window.
 * @param path The operand's address, for the findings.
 * @returns The shifting part, or a `base` finding on what shifts when the
 *   centre lies more than the shift range, 0.4 m, off the soles at the
 *   window's opening, middle or close.
 */
export function prepareBalanceKeep<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanBalance.IKeep<Instant>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { by = "hips", weight = 1, ramp, from, to }: typeof props = props;
  for (const [field, value, maximum] of [
    ["weight", weight, 1],
    ["ramp.in", ramp?.in ?? 0, Number.MAX_VALUE],
    ["ramp.out", ramp?.out ?? 0, Number.MAX_VALUE],
  ] as const)
    if (!(value >= 0 && value <= maximum))
      return refuseHumanMotion(
        {
          kind: "parameter",
          axis: `${path}.props.${field}`,
          value,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: field === "weight" ? 1 : null,
            unit: field === "weight" ? "" : "s",
          },
          reason: `the balance cannot use this ${field}`,
          fix: field === "weight" ? "give a share from 0 to 1" : "give finite nonnegative seconds",
        },
        context.offset,
      );

  const opening: ReturnType<typeof readBalanceBound> = from === undefined
    ? { success: true, value: phases.time(props.start) }
    : readBalanceBound(context, phases, from, `${path}.props.from`);
  if (!opening.success) return opening;
  const closing: ReturnType<typeof readBalanceBound> = to === undefined
    ? { success: true, value: phases.time(props.end) }
    : readBalanceBound(context, phases, to, `${path}.props.to`);
  if (!closing.success) return withContactWarnings(closing, opening);
  // Ramps longer than the window share it in their own ratio.
  const room: number = closing.value - opening.value;
  const longest: number = Math.max(ramp?.in ?? 0, ramp?.out ?? 0);
  const fitted: IAutoMovieMotionHumanBalance.IRamp | undefined =
    ramp === undefined || ramp.in + ramp.out <= room || room <= 0
      ? ramp
      : {
          in: (room * (ramp.in / longest)) / (ramp.in / longest + ramp.out / longest),
          out: (room * (ramp.out / longest)) / (ramp.in / longest + ramp.out / longest),
        };
  const timed: ReturnType<typeof prepareHumanTimedInfluence<"start" | "end">> =
    prepareHumanTimedInfluence<"start" | "end">(
      (instant): number => (instant === "start" ? opening.value : closing.value),
      {
        start: "start",
        end: "end",
        peak: weight,
        ...(fitted === undefined ? {} : { rise: fitted.in, fall: fitted.out }),
      },
      context,
    );
  if (!timed.success)
    return refuseHumanMotion(
      {
        kind: "parameter",
        axis: `${path}.props.${to === undefined ? "end" : "to"}`,
        value: closing.value,
        feasible: {
          kind: "range",
          minimum: opening.value,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the balance closes at ${closing.value} s, not after it opens at ${opening.value} s`,
        fix: "close the window after it opens",
      },
      context.offset + closing.value,
    );
  const influence: IAutoMovieMotionInfluence = timed.value;
  // An author's bound can reach past the action. Only the action's part plays.
  const first: number = Math.max(0, influence.start);
  const last: number = Math.min(phases.end, influence.end);
  if (weight === 0 || last <= first)
    return withContactWarnings(
      { success: true, value: prepareHumanPart({}) },
      opening,
      closing,
    );

  const warnings: IAutoMovieMotionError[] = [
    ...(opening.warnings ?? []),
    ...(closing.warnings ?? []),
  ];
  const stance: ReturnType<typeof prepareReadHumanStanceObservation> =
    prepareReadHumanStanceObservation(context);
  const place: ReturnType<typeof preparePlacedHumanBalanceCentre> =
    preparePlacedHumanBalanceCentre(context);
  const correction: ReturnType<typeof prepareCorrection> = prepareCorrection();
  if (!correction.success) return withContactWarnings(correction, { warnings });
  warnings.push(...(correction.warnings ?? []));
  const correct: Correct = correction.value;
  const weigh: (t: number) => number = prepareInfluenceKeyWeight(influence);
  const times: readonly IInfluenceKeyTime[] = [
    { type: "stop" as const, time: first },
    ...influenceKeyTimes(influence, true).filter(
      ({ time }: IInfluenceKeyTime): boolean => time > first && time < last,
    ),
    { type: "stop" as const, time: last },
  ];
  const checks: ReadonlySet<number> = new Set([first, (first + last) / 2, last]);
  const seconds: ReadonlyMap<number, IInfluenceKeyTime | undefined> = new Map([
    ...[...checks].map((t: number): [number, undefined] => [t, undefined]),
    ...times.map((key: IInfluenceKeyTime): [number, IInfluenceKeyTime] => [key.time, key]),
  ]);
  const keys: IHumanChangeKey[] = [];
  for (const [t, key] of [...seconds].sort(([a], [b]): number => a - b)) {
    const observed: ReturnType<typeof stance> = stance(t);
    if (!observed.success) return withContactWarnings(observed, { warnings });
    warnings.push(...(observed.warnings ?? []));
    const beneath: IAutoMovieMotionHumanPosture = observed.value;
    const placed: ReturnType<typeof place> = place(beneath);
    if (!placed.success) return withContactWarnings(placed, { warnings });
    warnings.push(...(placed.warnings ?? []));
    const [centre, base]: [IAutoMovieVector3, IAutoMovieVector3[]] = placed.value;
    if (checks.has(t)) {
      const margin: number =
        AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassMargin(base)(centre);
      if (margin < -HUMAN_BALANCE_RANGE)
        return withContactWarnings(
          refuseHumanMotion(
            {
              kind: "base",
              axis: `${path}.props.by`,
              value: by,
              feasible: {
                kind: "range",
                minimum: -HUMAN_BALANCE_RANGE,
                maximum: null,
                unit: "metres",
              },
              reason: `the centre lies ${(-margin).toFixed(3)} m off the soles at ${t.toFixed(3)} s, beyond the ${HUMAN_BALANCE_RANGE} m a shift of the ${by} reaches`,
              fix: "step under the load or reach less",
            },
            context.offset + t,
            centre,
          ),
          { warnings },
        );
    }
    if (key === undefined) continue;
    const changed: ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPosture>> =
      readHumanValidation(
        context,
        (): IAutoMovieMotionHumanPosture => correct(beneath, { centre, points: base }, weigh(t)),
        t,
      );
    if (!changed.success) return withContactWarnings(changed, { warnings });
    keys.push({ ...key, beneath, changed: changed.value });
  }
  return withContactWarnings(
    readHumanValidation(
      context,
      (): IAutoMovieMotionHumanPreparedPart =>
        prepareHumanPart({ tracks: prepareHumanChange(context, keys, first, last) }),
      first,
    ),
    { warnings },
  );

  /** How one posture brings a share of its centre's miss back. */
  function prepareCorrection(): IAutoMovieResult<Correct, IAutoMovieMotionError, null> {
    if (by === "trunk") {
      const trunk: ReturnType<typeof prepareHumanTrunkBalance> =
        prepareHumanTrunkBalance(context.body);
      if (!trunk.success) return trunk;
      const pitch: typeof trunk.value = trunk.value;
      return {
        ...trunk,
        value: (posture, _support, share): IAutoMovieMotionHumanPosture =>
          pitch(posture, share),
      };
    }
    const offset: ReturnType<typeof prepareSupportOffset> = prepareSupportOffset();
    return {
      success: true,
      value: (posture, support, share): IAutoMovieMotionHumanPosture => {
        const ahead: IAutoMovieVector3 = humanFrameForward(posture.yaw);
        const missed: number | null = offset(support, ahead);
        if (missed === null || missed === 0) return posture;
        const shifted = (by: number): IAutoMovieMotionHumanPosture => ({
          ...posture,
          root: AutoMovieCoreVector3.addScaled(posture.root, ahead, by),
        });
        // The planted legs stay behind, so the centre moves less than the hips.
        const error = (by: number): number =>
          AutoMovieCoreVector3.dot(
            AutoMovieCoreVector3.subtract(place(shifted(by)).value![0], support.centre),
            ahead,
          ) - missed;
        const farthest: number = Math.sign(missed) * HUMAN_BALANCE_RANGE;
        const short = (by: number): boolean => error(by) * missed < 0;
        const shift: number =
          Math.abs(missed) >= HUMAN_BALANCE_RANGE || !short(missed)
            ? missed
            : short(farthest)
              ? farthest
              : AutoMovieCoreMath.bracketedRoot(
                  error,
                  missed,
                  farthest,
                  HUMAN_BALANCE_TOLERANCE,
                );
        return shifted(share * shift);
      },
    };
  }
}

/** Carry a posture's centre over its support by a share of what it misses. */
type Correct = (
  posture: IAutoMovieMotionHumanPosture,
  support: IAutoMovieMotionHumanBalance.ISupport,
  share: number,
) => IAutoMovieMotionHumanPosture;
