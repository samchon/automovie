import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionJointTiming,
  IAutoMovieResult,
} from "@automovie/interface";

import { cast as humanPerformanceMeetingCast } from "../../human-performance-reading/human-performance-meeting/cast";
import { place as humanPerformanceMeetingPlace } from "../../human-performance-reading/human-performance-meeting/place";
import { plays as humanPerformanceMeetingPlays } from "../../human-performance-reading/human-performance-meeting/plays";
import { prepareSetsOut as humanPerformanceMeetingPrepareSetsOut } from "../../human-performance-reading/human-performance-meeting/prepareSetsOut";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IAgreeMotionJointTimingRole } from "../IAgreeMotionJointTimingRole";
import { agreeMotionJointTiming } from "../agreeMotionJointTiming";
import type { IJointTimingRecord } from "./IJointTimingRecord";
import type { IPartner } from "./IPartner";
import { fitJointTiming } from "./fitJointTiming";

type Measure = IAutoMovieMotionHumanActionContext.IJointMeasure |
  IAutoMovieMotionHumanActionContext.IJointGroup;

/*
 * The action context's timing reader (`IAutoMovieMotionHumanActionContext.timing`):
 * one agreed phase timing per mutual act, kept under the act's meeting key in
 * the meeting cache (`HumanPerformanceMeeting.key`) and agreed by the one
 * agreement a meeting's instants use (`agreeMotionJointTiming`).
 *
 * A role states its needs, then its partners' earlier actions are placed, up
 * to this role's start (`HumanPerformanceMeeting.place`). A partner whose part
 * of the act starts earlier states its own needs in that part and agrees the
 * record from every role stated, and this role reads it back. Any other
 * partner is measured at its set-out second before agreement when the act
 * declares a measurement. Its needs are checked against the record when
 * it plans, reading this role as finally placed. A role reads a
 * record another role agreed only while the record's last phase still lies
 * ahead of its own start, so a later repeat of the act agrees anew.
 */

/**
 * The timing reader of one placed action.
 * Parameter self: The performance's state.
 * Parameter subject: The action's performer.
 * Parameter start: The film second of the action's time zero, where this
 * role sets out.
 * Returns: The reader.
 */
export function reader(
  self: IHumanPerformanceState,
  subject: string,
  start: number,
  pending: (
    partner: IPartner,
    start: number,
    measure: Measure,
  ) => IAutoMovieResult<IAutoMovieMotionHumanActionContext, IAutoMovieMotionError, null>,
): NonNullable<IAutoMovieMotionHumanActionContext["timing"]> {
  return (
    act: string,
    roleName: string,
    partner: IPartner | readonly IPartner[],
    needs: readonly IAutoMovieMotionJointTiming.INeed[],
    measure?: Measure,
  ): ReturnType<typeof agreeMotionJointTiming> => {
    const others: readonly IPartner[] =
      "subject" in partner ? [partner] : partner;
    const cast: string[] = [
      subject,
      ...others.map((o: IPartner): string => o.subject),
    ];
    const played: readonly string[] = humanPerformanceMeetingCast(cast);
    function latest(): IJointTimingRecord | undefined {
      return [...self.timings].reverse().find(
        (record: IJointTimingRecord): boolean =>
          record.act === act &&
          humanPerformanceMeetingPlays(
            record.roles.map(
              ({
                subject: of,
              }: IAutoMovieMotionHumanPerformanceState.IJointRole): string =>
                of,
            ),
            played,
          ),
      );
    }
    const own: IAutoMovieMotionHumanPerformanceState.IJointNeeds = {
      start,
      needs: [...needs],
    };
    // A record another role agreed, while it still lies ahead.
    function agreed(): IAutoMovieMotionJointTiming | undefined {
      const timing: IJointTimingRecord | undefined = latest();
      return timing?.agreed !== undefined &&
        timing.by !== subject &&
        (timing.agreed.phases.at(-1)?.end ?? -Infinity) > start
        ? timing.agreed
        : undefined;
    }
    const early: IAutoMovieMotionJointTiming | undefined = agreed();
    if (early !== undefined)
      return fitJointTiming(early, subject, act, start, needs);

    // State this role's needs: beside the other roles' stated so far, or
    // alone where a record is already agreed (this role's own earlier
    // agreement, or a past repeat of the act).
    const kept: IJointTimingRecord | undefined = latest();
    const stated: IJointTimingRecord["roles"] = played.map(
      (
        of: string,
        i: number,
      ): IAutoMovieMotionHumanPerformanceState.IJointRole => ({
        subject: of,
        needs:
          of === subject
            ? own
            : kept === undefined || kept.agreed !== undefined
              ? undefined
              : kept.roles[i]!.needs,
      }),
    );
    self.timings.push({ act, roles: stated });
    const placed = humanPerformanceMeetingPlace(self, others, start);
    if (!placed.success) return placed;
    const planned: IAutoMovieMotionJointTiming | undefined = agreed();
    if (planned !== undefined) {
      const result = fitJointTiming(planned, subject, act, start, needs);
      return placed.warnings === undefined
        ? result
        : { ...result, warnings: placed.warnings };
    }

    const all = [...(latest()?.roles ?? stated)];
    const warnings: IAutoMovieMotionError[] = [...(placed.warnings ?? [])];
    const roles: IAgreeMotionJointTimingRole[] = [];
    const entries: IAutoMovieMotionHumanActionContext.IJointEntry[] = [];
    for (const [index, role] of all.entries()) {
      const of: string = role.subject;
      let demand = role.needs;
      if (demand === undefined || (measure !== undefined &&
        "group" in measure)) {
        const at: number = demand?.start ??
          humanPerformanceMeetingPrepareSetsOut(self, of)(start);
        if (measure === undefined) demand = { start: at, needs: [] };
        else {
          const other: IPartner = of === subject
            ? { role: roleName, subject }
            : others.find((p: IPartner): boolean => p.subject === of)!;
          const entry: ReturnType<typeof pending> = pending(other, at, measure);
          warnings.push(...(entry.warnings ?? []));
          if (!entry.success) return { ...entry, warnings };
          if ("group" in measure) {
            entries.push({ partner: other, context: entry.value });
            demand = { start: at, needs: [] };
          } else {
            const measured = measure.needs(other, entry.value);
            warnings.push(...(measured.warnings ?? []));
            if (!measured.success) return { ...measured, warnings };
            demand = { start: at, needs: [...measured.value] };
            all[index] = { subject: of, needs: demand };
          }
        }
      }
      roles.push({ subject: of, ...demand });
    }
    if (measure !== undefined && "group" in measure) {
      const measured = measure.group(entries);
      warnings.push(...(measured.warnings ?? []));
      if (!measured.success) return { ...measured, warnings };
      const bySubject = new Map(
        measured.value.map((item) => [item.subject, item.needs]),
      );
      for (const [index, role] of roles.entries()) {
        const required = bySubject.get(role.subject);
        if (required === undefined || measured.value.length !== roles.length) {
          const failure = refuseHumanMotion({
            performer: subject, act, kind: "participant", axis: "roles",
            value: measured.value.map((item) => item.subject),
            reason: `${act} must measure each role in the shared cast exactly once`,
            fix: "return one timing demand for each participant",
          }, start);
          return { ...failure, warnings };
        }
        const demand = { start: role.start, needs: [...required] };
        all[index] = { subject: role.subject, needs: demand };
        roles[index] = { subject: role.subject, ...demand };
      }
    }
    const record: ReturnType<typeof agreeMotionJointTiming> = agreeMotionJointTiming(
      roles,
    );
    if (record.success) {
      // A group can measure a shared path, but cannot silently drop a
      // constraint already stated by a role before the placement recursion.
      if (measure !== undefined && "group" in measure)
        for (const role of stated) {
          if (role.needs === undefined) continue;
          const check = fitJointTiming(
            record.value,
            role.subject,
            act,
            role.needs.start,
            role.needs.needs,
          );
          if (!check.success) return { ...check, warnings };
        }
      self.timings.push({ act, roles: all, agreed: record.value, by: subject });
    }
    return warnings.length === 0
      ? record
      : { ...record, warnings: [...warnings, ...(record.warnings ?? [])] };
  };
}
