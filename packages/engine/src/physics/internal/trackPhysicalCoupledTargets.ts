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
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import type { IPhysicalContactTargetSeed } from "./IPhysicalContactTargetSeed";
import { prepareFitPhysicalCoupledTargetGroup } from "./fitPhysicalCoupledTargetGroup";
import { preparePhysicalContactTargetSeed } from "./preparePhysicalContactTargetSeed";

import { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Prepare the coupled targets of one body over a bound run: the admitted group
 * it belongs to at each output step, one at most.
 * Parameter body: The member whose tracking requests the fit.
 * Returns: The reader of one substep, which fits every member of the body's
 * group against the same native scene snapshot, then replaces each member's
 * interval plan together. The caller samples its own plan afterwards; later
 * members reuse theirs.
 */
export function prepareTrackPhysicalCoupledTargets(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
  body: Body,
): (moment: ITrackPhysicalCoupledTargetsMoment) => void {
  const nativeRate: number = input.rate * input.substeps!;
  const floor: number = input.floor - input.contactTolerance!;
  const schedule: IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule =
    bound.coupling?.schedule ?? [];
  const seeds: ReturnType<typeof preparePhysicalContactTargetSeed>[] =
    input.bodies.map(
      (
        member: Body,
        at: number,
      ): ReturnType<typeof preparePhysicalContactTargetSeed> =>
        preparePhysicalContactTargetSeed(member, at, bound),
    );
  const samplers: ReturnType<
    typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget
  >[] = input.bodies.map(
    (
      member: Body,
    ): ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget> =>
      AutoMovieEnginePhysicalTracking.prepareSampleTarget(member),
  );
  const supports: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalContactSupportGoals
  >[] = input.bodies.map(
    (
      member: Body,
    ): ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalContactSupportGoals
    > =>
      AutoMovieEnginePhysics.preparePhysicalContactSupportGoals(
        member,
        input.floor,
        input.contactTolerance!,
        input.rate,
      ),
  );
  const slots: (ICoupledTargetSlot | undefined)[] = schedule.map(
    (
      groups:
        | readonly IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup[]
        | undefined,
    ): ICoupledTargetSlot | undefined => {
      const position: number =
        groups?.findIndex(
          (
            candidate: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup,
          ): boolean => candidate.bodies.includes(body),
        ) ?? -1;
      const group:
        | IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup
        | undefined = groups?.[position];
      return group === undefined
        ? undefined
        : {
            group,
            position,
            places: group.bodies.map((member: Body): number =>
              bound.ids.indexOf(member.id),
            ),
            fit: prepareFitPhysicalCoupledTargetGroup(group, {
              scene: input,
              geometry: bound.geometry!,
              floor,
            }),
          };
    },
  );
  return (moment: ITrackPhysicalCoupledTargetsMoment): void => {
    const { step, t } = moment;
    const label: string = moment.target.coupledGroup!;
    const slot: ICoupledTargetSlot | undefined = slots[step];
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
      slot.group.bodies.map(
        (member: Body, index: number): ITrackPhysicalCoupledTargetsMember => {
          let target: Target = moment.target;
          if (member !== body) {
            const before: boolean = bound.contactReleased.includes(member.id);
            const sampled: ReturnType<
              ReturnType<
                typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget
              >
            > = samplers[slot.places[index]!]!(
              member.targets[step]!,
              moment.contacts,
              t,
              before,
            );
            if (sampled.released && !before)
              bound.contactReleased.push(member.id);
            target = sampled.target;
          }
          const revision: number =
            member === body
              ? moment.revision
              : (moment.recovery[member.id]?.revision ?? 0);
          return {
            body: member,
            target,
            revision,
            seed: seeds[slot.places[index]!]!(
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
            index: number,
          ): Parameters<
            ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>
          >[0]["members"][number] => ({
            body: member.body.id,
            target: { ...member.target, segments: member.seed.targets },
            supports: supports[slot.places[index]!]!(
              member.target,
              step / input.rate,
              step,
              moment.recovery[member.body.id],
            ),
          }),
        ),
      });

    // Publish only after the whole group converged.
    for (const [index, member] of members.entries()) {
      const at: number = slot.places[index]!;
      bound.contactTargets[at] = AutoMovieEnginePhysicalTargetInterval.plan({
        step,
        revision: member.revision,
        time: t,
        rate: input.rate,
        nativeRate,
        previous: bound.contactTargets[at],
        initial: member.seed.initial,
        targets: fit.targets[member.body.id]!,
      });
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
  /*
   * Its members' positions in the input's bodies.
   */
  places: readonly number[];
  /*
   * The fit of the group, prepared for its interval.
   */
  fit: ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>;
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
  target: Target;
  revision: number;
  seed: IPhysicalContactTargetSeed;
}
