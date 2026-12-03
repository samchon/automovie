import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePoses,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalCoupledTargetError } from "../AutoMovieEnginePhysicalCoupledTargetError";
import {
  AutoMovieEnginePhysicalTargetInterval,
} from "../AutoMovieEnginePhysicalTargetInterval";
import type { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";
import type { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import type { IPhysicalContactTargetSeed } from "./IPhysicalContactTargetSeed";
import { prepareFitPhysicalCoupledTargetGroup } from "./prepareFitPhysicalCoupledTargetGroup";
import { preparePhysicalContactBindingAdmission } from "./preparePhysicalContactBindingAdmission";
import type { preparePhysicalContactTargetSeed } from "./preparePhysicalContactTargetSeed";

/*
 * Prepare each admitted coupled target group once for the bound run.
 * Returns: The reader of one substep, which fits every member of the body's
 * group against the same native scene snapshot, then replaces each member's
 * interval plan together. The caller samples its own plan afterwards; later
 * members reuse theirs.
 */
export function prepareTrackPhysicalCoupledTargets(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
  preparedBodies: readonly prepareTrackPhysicalCoupledTargets.IPhysicalContactTrackingBody[],
): (bodyIndex: number, moment: ITrackPhysicalCoupledTargetsMoment) => void {
  const nativeRate: number = input.rate * input.substeps!;
  const floor: number = input.floor - input.contactTolerance!;
  const schedule: IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule =
    bound.coupling?.schedule ?? [];
  const admission: ReturnType<typeof preparePhysicalContactBindingAdmission> =
    preparePhysicalContactBindingAdmission(input.bodies);
  const slots = schedule.map((groups, step) => {
    const byBody: (ICoupledTargetSlot | undefined)[] = [];
    for (const [position, group] of (groups ?? []).entries()) {
      const members = group.bodies.map((member): ICoupledTargetStepMember => ({
        ...preparedBodies[bound.ids.indexOf(member.id)]!,
        target: member.targets[step]!,
      }));
      const slot: ICoupledTargetSlot = {
        group,
        position,
        time: step / input.rate,
        members,
        fit: prepareFitPhysicalCoupledTargetGroup(
          group,
          { scene: input, geometry: bound.geometry!, floor },
          admission,
        ),
      };
      for (const member of members)
        if (byBody[member.index] === undefined) byBody[member.index] = slot;
    }
    return byBody;
  });
  return (bodyIndex, moment): void => {
    const { step, t } = moment;
    const body = input.bodies[bodyIndex]!;
    const label: string = moment.target.coupledGroup!;
    const slot: ICoupledTargetSlot | undefined = slots[step]?.[bodyIndex];
    if (slot === undefined || slot.group.group !== label)
      throw new AutoMovieEnginePhysicalCoupledTargetError({
        step,
        group: label,
        members: [body.id],
        kind: "refused",
        reason: "declaration",
        detail: "The frame requires an admitted coupled target group.",
      });

    // Every member reads the caller's snapshot, with authored roots in place.
    const actual: Record<string, IAutoMoviePoses> = { ...moment.scene };
    const members: ITrackPhysicalCoupledTargetsMember[] =
      slot.members.map(
        (prepared: ICoupledTargetStepMember): ITrackPhysicalCoupledTargetsMember => {
          const member: Body = prepared.body;
          let target: Target = moment.target;
          if (member !== body) {
            const before: boolean = bound.contactReleased[prepared.index] === true;
            const sampled: ReturnType<
              ReturnType<
                typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget
              >
            > = prepared.sample(
              prepared.target,
              moment.contacts,
              t,
              before,
            );
            if (sampled.released && !before) {
              bound.contactReleased[prepared.index] = true;
              bound.contactReleaseOrder.push(prepared.index);
            }
            target = sampled.target;
          }
          const revision: number =
            member === body
              ? moment.revision
              : (moment.recovery[member.id]?.revision ?? 0);
          return {
            body: member,
            prepared,
            target,
            revision,
            seed: prepared.seed(
              target,
              step,
              revision,
              moment.scene,
            ),
          };
        },
      );
    for (const member of members) actual[member.body.id] = member.seed.actual;
    const fit: ReturnType<ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>> =
      slot.fit({
        actual,
        members: members.map(
          (
            member: (typeof members)[number],
          ): Parameters<
            ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>
          >[0]["members"][number] => ({
            body: member.body.id,
            target: { ...member.target, segments: member.seed.targets },
            supports: member.prepared.supports(
              member.target,
              slot.time,
              step,
              moment.recovery[member.body.id],
            ),
          }),
        ),
      });

    // Publish only after the whole group converged.
    for (const member of members) {
      const at: number = member.prepared.index;
      const previous = bound.contactTargets[at];
      const next = AutoMovieEnginePhysicalTargetInterval.plan(
        {
          step,
          revision: member.revision,
          time: t,
          rate: input.rate,
          nativeRate,
          previous: previous?.plan,
          initial: member.seed.initial,
          targets: fit.targets[member.body.id]!,
        },
        previous?.sample,
      );
      bound.contactTargets[at] = AutoMovieEnginePhysicalTargetInterval.prepare(next, input.rate);
    }
    const { fits } = bound.coupling!;
    if (fits[step] === undefined) fits[step] = [];
    fits[step][slot.position] = fit.report;
  };
}
type Body = IAutoMoviePhysicalSimulationInput.IBody;

type Target = IAutoMoviePhysicalSimulationInput.ITarget;

/*
 * A body's admitted group at one output step.
 */
interface ICoupledTargetSlot {
  group: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup;
  /*
   * The group's position in the step's schedule.
   */
  position: number;
  time: number;
  /*
   * Its members and their readers in group order.
   */
  members: readonly ICoupledTargetStepMember[];
  /*
   * The fit of the group, prepared for its interval.
   */
  fit: ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>;
}

export namespace prepareTrackPhysicalCoupledTargets {
  /** One body's readers shared by its ordinary and coupled target tracking. */
  export interface IPhysicalContactTrackingBody {
    body: Body;
    index: number;
    seed: ReturnType<typeof preparePhysicalContactTargetSeed>;
    sample: ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget>;
    supports: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalContactSupportGoals>;
  }
}

interface ICoupledTargetStepMember extends prepareTrackPhysicalCoupledTargets.IPhysicalContactTrackingBody {
  target: Target;
}

interface ITrackPhysicalCoupledTargetsMoment {
  /*
   * The body's sampled target for this substep.
   */
  readonly target: Target;
  readonly step: number;
  /*
   * Native substep time, film seconds.
   */
  readonly t: number;
  /*
   * That member's balance revision.
   */
  readonly revision: number;
  /*
   * Simultaneous world poses of every scene body.
   */
  readonly scene: Readonly<Record<string, IAutoMoviePoses>>;
  readonly contacts: readonly IAutoMovieContactReceipt[];
  readonly recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;
}

interface ITrackPhysicalCoupledTargetsMember {
  body: Body;
  prepared: ICoupledTargetStepMember;
  target: Target;
  revision: number;
  seed: IPhysicalContactTargetSeed;
}
