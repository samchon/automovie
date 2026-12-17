import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePreparationHost,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IResult as IPrepareHumanContextResult } from "../human-performance-aim/prepare-human-context/IResult";
import { release as stationarySeatAdmissionRelease } from "../locomotion/stationary-seat-admission/release";
import type { IMotionSettlementBinding } from "../motion-compiler/trace/IMotionSettlementBinding";
import type { IMotionSettlementReport } from "../motion-compiler/trace/IMotionSettlementReport";
import type { MotionSettlementCause } from "../motion-compiler/trace/MotionSettlementCause";
import { prepareSettlementTrace } from "../motion-compiler/trace/prepareSettlementTrace";
import type { IPhaseTiming } from "../phase-clock/IPhaseTiming";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./prepare-pace-human-motion/IHandover";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import { handover as preparePaceHumanMotionHandover } from "./prepare-pace-human-motion/handover";
import { prepareLocate } from "./prepareLocate";
import { previewHumanMotion } from "./previewHumanMotion";
import { readAuthoredHumanMotion } from "./readAuthoredHumanMotion";

/**
 * A placed action's motion prepared again in its own context on the placed
 * film, its timing as it was placed.
 */
export function prepareAgain(
  settle: IPrepareHumanContextResult["settle"],
  playing: IAutoMovieMotionHumanPlaying,
  context: IAutoMovieMotionHumanActionContext,
  original: IAutoMovieMotionHumanPrepared,
  located: ReturnType<ReturnType<typeof prepareLocate>>,
  { arms, seats, mount, fixed }: IPreparePaceHumanMotionResults,
  attempted: boolean,
  locateFinding: (finding: IAutoMovieMotionError) => IAutoMovieMotionError,
  startTime: number,
  endTime: number,
  canSkip?: () => boolean,
  locatedMotion?: IAutoMovieMotionHumanPrepared,
  originalWarnings?: readonly IAutoMovieMotionError[],
  explanation?: IMotionSettlementBinding,
  settlementCause?: MotionSettlementCause,
  originalErrors?: readonly IAutoMovieMotionError[],
): NonNullable<IAutoMovieMotionHumanSegment["prepare"]> {
  const { template } = playing;
  const { end, events, decisive, launches } = original;
  const held = originalErrors === undefined
    ? undefined
    : { ...context.entry.holds };
  const explain: ReturnType<typeof prepareSettlementTrace> | undefined =
    explanation && prepareSettlementTrace(explanation, startTime, endTime);
  // Only the occurrence's own clock can govern the placed tracks. Auxiliary
  // clocks can change independently when their targets settle.
  const whole: readonly IPhaseTiming[] | undefined =
    fixed?.sequences?.filter(({ clock }): boolean => clock.end === end);
  const placed: IPhaseTiming | undefined = whole?.length === 1
    ? whole[0]
    : undefined;
  function filterWarnings(
    list: readonly IAutoMovieMotionError[] | undefined,
    report: IMotionSettlementReport | undefined,
  ): Pick<IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError>, "warnings"> {
    const warnings: IAutoMovieMotionError[] = [];
    for (const warning of list ?? []) {
      const locatedWarning: IAutoMovieMotionError = locateFinding(warning);
      const time: number | undefined = locatedWarning.location?.filmTime;
      if (time === undefined || (time >= startTime && time <= endTime)) {
        warnings.push(locatedWarning);
        report?.published(time);
      } else report?.filtered(time);
    }
    return warnings.length === 0 ? {} : { warnings };
  }
  return (
    stops: readonly IAutoMovieMotionWeaponContact[],
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError> => {
    const ordinary: boolean = stops.length === 0;
    if (
      ordinary &&
      (!attempted || (held !== undefined && held.left === context.entry.holds.left &&
        held.right === context.entry.holds.right)) &&
      locatedMotion !== undefined &&
      canSkip?.() === true
    ) {
      fixed = undefined;
      seats = undefined;
      mount = undefined;
      const report: IMotionSettlementReport | undefined = explain?.(true);
      const metadata = filterWarnings(originalWarnings, report);
      if (attempted && originalErrors !== undefined) {
        const errors: IAutoMovieMotionError[] = originalErrors.map(
          locateFinding,
        );
        report?.errors(errors, end);
        return { success: false, value: locatedMotion, errors, ...metadata };
      }
      return { success: true, value: locatedMotion, ...metadata };
    }
    const report: IMotionSettlementReport | undefined = explain?.(
      false,
      ordinary ? settlementCause : undefined,
    );
    const handover: IPreparePaceHumanMotionHandover =
      preparePaceHumanMotionHandover({ arms, seats, mount, fixed });
    if (placed !== undefined) handover.placedSequence = placed;
    const finish = (globalThis as IAutoMoviePreparationHost).__automovieMotionPhase?.(
      "replanning",
      context.subject,
      playing.name,
    );
    let prepared: ReturnType<typeof readAuthoredHumanMotion>;
    try {
      prepared = settle(
        context,
        ({ notice: _notice, ...settled }) => readAuthoredHumanMotion(
          {
            ...settled,
            handover,
            ...(stops.length === 0 ? {} : { stops }),
          },
          template,
        ),
      );
    } finally {
      finish?.();
    }
    const value: IAutoMovieMotionHumanPrepared = prepared.value ?? original;
    const preview: IAutoMovieMotionHumanPrepared | undefined = attempted || !prepared.success
      ? previewHumanMotion(value, attempted ? events : [])
      : undefined;
    const motion: IAutoMovieMotionHumanPrepared = located(preview
      ? { ...preview, end }
      : {
          ...value,
          end,
          events,
          // The settled sweep and capture receipts refer to the placed launches.
          launches,
          ...(decisive === undefined ? {} : { decisive }),
        });

    fixed = undefined;
    handover.fixed = undefined;
    seats = undefined;
    mount = undefined;
    handover.mount = undefined;
    stationarySeatAdmissionRelease(handover);
    const metadata: Pick<typeof prepared, "warnings"> = filterWarnings(
      prepared.warnings,
      report,
    );
    if (prepared.success) return { success: true, value: motion, ...metadata };
    const errors: IAutoMovieMotionError[] = prepared.errors.map(locateFinding);
    report?.errors(errors, prepared.value === null ? undefined : preview?.end);
    return { success: false, value: motion, errors, ...metadata };
  };
}
