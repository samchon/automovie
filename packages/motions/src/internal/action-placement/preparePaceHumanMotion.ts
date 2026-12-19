import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAlignedArmTrial } from "../arm-trajectory/solver/IAlignedArmTrial";
import { preserveHumanSettlement } from "../part-composition/preserveHumanSettlement";
import type { IRefusedGroup } from "./IRefusedGroup";
import type { ISource } from "./ISource";
import type { ISpan } from "./ISpan";
import { REPLANS } from "./REPLANS";
import type { IHandover as IPreparePaceHumanMotionHandover } from "./prepare-pace-human-motion/IHandover";
import type { IPaced as IPreparePaceHumanMotionPaced } from "./prepare-pace-human-motion/IPaced";
import type { IResults as IPreparePaceHumanMotionResults } from "./prepare-pace-human-motion/IResults";
import { handover as preparePaceHumanMotionHandover } from "./prepare-pace-human-motion/handover";
import { results as preparePaceHumanMotionResults } from "./prepare-pace-human-motion/results";
import { span } from "./span";

/**
 * A motion prepared at the time it needs: a motion that moves a hand faster
 * than its speed bound is prepared again slower, by the factor its refusal
 * names, the span it needs over the span it had.
 *
 * Scaling time by a factor keeps a path and divides every speed on it by the
 * factor (Hollerbach 1984, "Dynamic scaling of manipulator trajectories", J Dyn
 * Syst Meas Control 106:102), so one preparation more meets the bound where the
 * path stays. A span held by another clock at one end, such as speech or a
 * partner, grows by less than that proportion: a source's second refusal steps
 * to the later of that factor's time and the time the secant through its two
 * refusals puts the remaining time deficit at zero. A replanned arm can
 * follow a different path, changing the required span as well as the time
 * available. The secant can accelerate placement within two
 * ordinary factor steps, the greatest tempo those steps would ask at the
 * current reading. A distant estimate leaves the next step to the measured
 * factor so weak slopes cannot trigger an arbitrarily large extrapolation.
 * A group that declares a fixed clock refuses immediately. A preparation stops at the first
 * arm group that refuses, so one that meets a group's need can reveal
 * another's, stepped to in turn: each refusing source has its own replans
 * (`REPLANS`), a group of the preparation by its place among them, any other
 * refusal under none. A source that still refuses has the action refused with
 * the whole time it needs. The slower time reaches the template through the
 * action's time scale (`IAutoMovieMotionHumanActionContext.tempo`).
 */
export function preparePaceHumanMotion<Motion, Fallback = Motion, P extends object = object>(
  prepare: (
    context: IAutoMovieMotionHumanActionContext<P>,
  ) => IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback>,
  placing: boolean = false,
): (
  context: IAutoMovieMotionHumanActionContext<P>,
  previous?: IPreparePaceHumanMotionResults,
  armTrial?: IAlignedArmTrial,
) => IPreparePaceHumanMotionPaced<IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null>> {
  type Outcome = IAutoMovieResult<Motion, IAutoMovieMotionError, Fallback | null>;
  type Trial = ISource & {
    needs: number;
    clock: IAutoMovieMotionHumanArmPlanned.ISpan | undefined;
    previous: Trial | undefined;
  };
  return (
    context: IAutoMovieMotionHumanActionContext<P>,
    previous?: IPreparePaceHumanMotionResults,
    armTrial?: IAlignedArmTrial,
  ): IPreparePaceHumanMotionPaced<Outcome> => {
    const first: number = context.tempo ?? 1;
    function attempt(
      tempo: number,
      sources: readonly Trial[],
      earlier: IPreparePaceHumanMotionResults | undefined,
    ): IPreparePaceHumanMotionPaced<Outcome> {
      const paced: IAutoMovieMotionHumanActionContext<P> =
        tempo === first
          ? context
          : preserveHumanSettlement(context, { ...context, tempo });
      let refused: IRefusedGroup | undefined;
      const handover: IPreparePaceHumanMotionHandover =
        preparePaceHumanMotionHandover(
          earlier,
          (group: string, error: unknown, stretches?: boolean): void => {
            refused = { group, error, stretches };
          },
          placing,
        );
      if (armTrial !== undefined && earlier === undefined && tempo === first)
        handover.armTrial = armTrial;
      let notices: IAutoMovieMotionError[] | undefined;
      const motion: Outcome = prepare(preserveHumanSettlement(paced, {
        ...paced,
        handover,
        ...(paced.notice === undefined ? {} : {
          notice: (finding): void => { (notices ??= []).push(finding); },
        }),
      }));
      function finish(result: Outcome): IPreparePaceHumanMotionPaced<Outcome> {
        for (const finding of notices ?? [])
          if (finding.severity === "warning") paced.notice?.(finding);
        const results: IPreparePaceHumanMotionResults = preparePaceHumanMotionResults(
          handover,
        );
        // The arm group reports every failure, including geometric misses.
        // Only duration findings can change the pace. Retain no refusal if
        // settlement would inherit a seed, clock, fit or deferred admission.
        const fixed: IPreparePaceHumanMotionResults["fixed"] = results.fixed;
        const original: boolean = !result.success && result === motion && earlier === undefined &&
          handover.paceRead !== true && result.errors.every((error) => span(error) === undefined) &&
          results.arms.length === 0 && results.seats === undefined && results.mount === undefined &&
          (fixed === undefined || (
            fixed.walk.placed === undefined && fixed.support.placed === undefined &&
            fixed.mount.placed === undefined &&
            Reflect.ownKeys(fixed).every((key) => key === "walk" || key === "support" || key === "mount")
          ));
        return {
          context: paced,
          motion: result,
          ...(original && { originalRefusal: true as const }),
          results,
        };
      }
      if (motion.success || motion.errors.length !== 1) return finish(motion);
      const error: IAutoMovieMotionError = motion.errors[0]!;
      const read: ISpan | undefined = span(error);
      const factor: number = read === undefined ? 1 : read.needs / read.had;
      const source: IRefusedGroup | undefined =
        refused !== undefined && refused.error === error ? refused : undefined;
      if (read === undefined || factor <= 1 || source?.stretches === false)
        return finish(motion);
      const group: ISource["group"] = source?.group ?? read.group;
      const last: Trial | undefined = sources.find(
        (source: Trial): boolean => source.group === group,
      );
      const replans: number = last?.replans ?? 0;
      // Only the refusing group owns this measurement. Other groups may
      // have left a warm path from a previous preparation in the handover.
      const warm: IAutoMovieMotionHumanArmPlanned.IWarm | undefined =
        source === undefined ? undefined : handover.last.find(
          (item: IAutoMovieMotionHumanArmPlanned.IWarm): boolean =>
            item.group === group && item.span.end - item.span.start === read.had &&
            !handover.warm.includes(item),
        );
      const clock: IAutoMovieMotionHumanArmPlanned.ISpan | undefined = warm?.span;
      const trial: Trial = {
        group,
        replans: replans + 1,
        tempo,
        had: read.had,
        needs: read.needs,
        clock,
        previous: last,
      };
      if (replans >= REPLANS) {
        const history: string[] = [];
        for (
          let step: Trial | undefined = trial;
          step !== undefined;
          step = step.previous
        ) {
          const phases: typeof clock = step.clock;
          const intervals: string = phases === undefined ? "" :
            ` (reach ${phases.ready - phases.start} s, hold ${phases.relax - phases.ready} s, return ${phases.end - phases.relax} s)`;
          history.unshift(
            `tempo ${step.tempo}, had ${step.had} s, needed ${step.needs} s${intervals}`,
          );
        }
        const total: number = (tempo / first) * factor;
        const fix: string = last !== undefined && read.had <= last.had
          ? "move a cue that holds the movement span, or shorten the hand path"
          : "give the action more time";
        return finish({
          ...motion,
          errors: [{
            ...error,
            value: total,
            feasible: null,
            expected: fix,
            reason: `the action needs at least ${total} times its time for its hands to move within the speed bound. Group ${group ?? "unassigned"} tried ${history.join(" then ")}`,
            fix,
            source: error,
          }],
        });
      }
      // Ask for at most the extrapolation of two measured factor steps.
      const measured: number = tempo * factor;
      if (!Number.isFinite(measured) || measured <= tempo)
        return finish(motion);
      const deficit: number = read.needs - read.had;
      const grown: number =
        last === undefined || tempo <= last.tempo || read.had <= last.had
          ? 0
          : read.had - last.had;
      // A fixed dwell consumes wall time but cannot pay a transport
      // deficit. Infer the moving seconds from the two placed clocks.
      const moving: number = grown > 0
        ? (grown * tempo) / (tempo - last!.tempo)
        : last === undefined && clock !== undefined && clock.ready < clock.relax
          ? (clock.ready - clock.start) + (clock.end - clock.relax)
          : 0;
      const transport: number = moving > 0 && moving < read.had
        ? tempo + (deficit * tempo) / moving
        : measured;
      const closed: number = grown > 0
        ? (last!.needs - last!.had) - deficit
        : 0;
      const secant: number =
        closed > 0 ? tempo + (deficit * (tempo - last!.tempo)) / closed : 0;
      // Cover rounding at the root without crossing the two-step bound.
      let nextTempo: number = measured;
      const forecast: number = Math.max(
        transport / measured <= factor ? transport : measured,
        secant / measured <= factor ? secant : measured,
      );
      if (
        Number.isFinite(forecast) &&
        forecast > measured &&
        forecast / measured <= factor
      ) {
        const outward: number = AutoMovieCoreMath.adjacentFloat64(
          forecast,
          true,
        );
        nextTempo = outward / measured <= factor ? outward : forecast;
      }
      if (!Number.isFinite(nextTempo) || nextTempo <= tempo)
        return finish(motion);
      return attempt(
        nextTempo,
        [...sources.filter((source: Trial): boolean => source !== last), trial],
        preparePaceHumanMotionResults(handover),
      );
    }
    return attempt(first, [], previous);
  };
}
