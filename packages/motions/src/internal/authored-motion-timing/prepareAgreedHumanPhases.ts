import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAgreedRole,
  IAutoMovieMotionHumanAgreedTiming,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionJointTiming,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";

/**
 * Lay out a role's clock at the phase ends its mutual act agrees on.
 *
 * Each role's least lengths are those of its own declared sequence, read from
 * that role's entry, body, skill and parameters. The roles agree through the
 * performance (`agreeMotionJointTiming`), and each phase of this role is then
 * pinned to its agreed film second, as Ruckig retimes every joint to the
 * synchronized time (ruckig 14c9814, `include/ruckig/calculator_target.hpp`,
 * `TargetCalculator::calculate`).
 *
 * Parameter context: The action's context; its own role alone is timed when it
 * has no performance.
 * Parameter timing: The declared act.
 * Parameter own: This role's sequence, with the occurrence's own lengths.
 * Parameter partners: The other performers with their roles.
 * Returns: The clock, the sequence's own refusal, a partner's, or the
 * agreement's.
 */
export function prepareAgreedHumanPhases<
  Phase extends string,
  Alias extends string,
>(
  context: IAutoMovieMotionHumanActionContext,
  timing: IAutoMovieMotionHumanAgreedTiming<Phase, Alias>,
  own: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>,
  partners: readonly IAutoMovieMotionHumanActionContext.IPartner[],
): ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>> {
  type Clock = ReturnType<
    typeof prepareAuthoredHumanPhaseSequenceResult<Phase, Alias>
  >;
  const alone: Clock = prepareAuthoredHumanPhaseSequenceResult(context, own);
  if (!alone.success || context.timing === undefined) return alone;
  for (const [i, partner] of partners.entries())
    if (!Object.hasOwn(timing.roles, partner.role))
      return refuseHumanMotion({
        kind: "participant",
        axis: `partners[${i}].role`,
        value: partner.role,
        feasible: { kind: "alternatives", values: Object.keys(timing.roles) },
        reason: `the ${timing.act} has no role "${partner.role}"`,
        fix: "give each partner a role the act declares",
      }, context.offset);
  const agreed: IAutoMovieResult<IAutoMovieMotionJointTiming, IAutoMovieMotionError, null> =
    context.timing(
      timing.act,
      timing.role,
      partners,
      needs(timing.roles[timing.role]!, alone.value),
      {
        action: (
          partner: IAutoMovieMotionHumanActionContext.IPartner,
        ): AutoMovieMotionHumanActionKey =>
          timing.roles[partner.role]!.action,
        needs: (
          partner: IAutoMovieMotionHumanActionContext.IPartner,
          entry: IAutoMovieMotionHumanActionContext,
        ): IAutoMovieResult<readonly IAutoMovieMotionJointTiming.INeed[], IAutoMovieMotionError, null> => {
          const role: IAutoMovieMotionHumanAgreedRole<Phase, Alias> =
            timing.roles[partner.role]!;
          const measured: Clock = prepareAuthoredHumanPhaseSequenceResult(
            entry,
            role.props,
          );
          return measured.success
            ? { ...measured, value: needs(role, measured.value) }
            : measured;
        },
      },
    );
  if (!agreed.success) return withContactWarnings(agreed, alone);
  const together: Clock = prepareAuthoredHumanPhaseSequenceResult(context, {
    ...(own.names === undefined ? {} : { names: own.names }),
    phases: own.phases.map(
      (
        phase: IAutoMovieMotionHumanPhases.IPhase<Phase>,
        i: number,
      ): IAutoMovieMotionHumanPhases.IPhase<Phase> => ({
        name: phase.name,
        ...(phase.event === undefined ? {} : { event: phase.event }),
        length: {
          type: "at",
          // A role that joins after a phase has no time left in it.
          time: Math.max(0, agreed.value.phases[i]!.end - context.offset),
        },
      }),
    ),
  });
  return withContactWarnings(
    together.success
      ? { ...together, value: { ...together.value, uses: alone.value.uses } }
      : together,
    alone,
    agreed,
  );
}

/** A role's lengths as its clock lays them out, with the lengths it cannot take. */
function needs<Phase extends string, Alias extends string>(
  role: IAutoMovieMotionHumanAgreedRole<Phase, Alias>,
  clock: IAutoMovieMotionHumanPhases<Phase | Alias | "start" | "end">,
): IAutoMovieMotionJointTiming.INeed[] {
  return role.props.phases.map(
    (
      { name }: IAutoMovieMotionHumanPhases.IPhase<Phase>,
      i: number,
    ): IAutoMovieMotionJointTiming.INeed => {
      const next: Phase | "end" = role.props.phases[i + 1]?.name ?? "end";
      const blocked: readonly IAutoMovieMotionJointTiming.IBlocked[] | undefined =
        role.blocked?.[name];
      return {
        name,
        least: clock.time(next) - clock.time(name),
        ...(blocked === undefined ? {} : { blocked }),
      };
    },
  );
}
