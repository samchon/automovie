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
import { fitPhysicalCoupledTargetGroup } from "./fitPhysicalCoupledTargetGroup";
import { preparePhysicalContactTargetSeed } from "./preparePhysicalContactTargetSeed";

import { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Fit every member of the caller's admitted group against the same native scene
 * snapshot, then replace each member's interval plan together. The caller
 * samples its own plan afterwards; later members reuse theirs.
 */
export function trackPhysicalCoupledTargets(
  props: ITrackPhysicalCoupledTargetsProps,
): void {
  const { input, bound, step } = props;
  const label: string = props.target.coupledGroup!;
  const groups:
    | readonly IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup[]
    | undefined = bound.coupling?.schedule[step];
  const position: number =
    groups?.findIndex(
      (
        candidate: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup,
      ): boolean => candidate.group === label,
    ) ?? -1;
  const group: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup | undefined =
    groups?.[position];
  if (group === undefined || !group.bodies.includes(props.body))
    throw new AutoMovieEnginePhysicalCoupledTargetError({
      step,
      group: label,
      members: [props.body.id],
      kind: "refused",
      reason: "declaration",
      detail: "The frame requires an admitted coupled target group.",
    });

  // Every member reads the caller's snapshot, with authored roots in place.
  const actual: Record<string, IAutoMoviePoses> = { ...props.scene };
  const members: ITrackPhysicalCoupledTargetsMember[] = group.bodies.map(
    (
      body: Body,
    ): {
      body: Body;
      target: Target;
      revision: number;
      seed: IPhysicalContactTargetSeed;
    } => {
      const target: Target =
        body === props.body
          ? props.target
          : AutoMovieEnginePhysicalTracking.sampleTarget(
              body,
              body.targets[step]!,
              props.contacts,
              props.seconds,
              bound.contactReleased,
            );
      const revision: number =
        body === props.body
          ? props.revision
          : (props.recovery[body.id]?.revision ?? 0);
      const seed: IPhysicalContactTargetSeed = preparePhysicalContactTargetSeed(
        body,
        target,
        bound,
        step,
        revision,
        props.scene,
      );
      actual[body.id] = seed.actual;
      return { body, target, revision, seed };
    },
  );
  const fit: ReturnType<typeof fitPhysicalCoupledTargetGroup> =
    fitPhysicalCoupledTargetGroup(group, {
      scene: input,
      actual,
      geometry: bound.geometry!,
      floor: input.floor - input.contactTolerance!,
      members: members.map(
        (
          member: (typeof members)[number],
        ): Parameters<
          typeof fitPhysicalCoupledTargetGroup
        >[1]["members"][number] => ({
          body: member.body.id,
          target: { ...member.target, segments: member.seed.targets },
          supports: AutoMovieEnginePhysics.physicalContactSupportGoals(
            member.body,
            member.target,
            input.floor,
            input.contactTolerance!,
            step / input.rate,
            input.rate,
            step,
            props.recovery[member.body.id],
          ),
        }),
      ),
    });

  // Publish only after the whole group converged.
  for (const member of members) {
    const at: number = bound.ids.indexOf(member.body.id);
    bound.contactTargets[at] = AutoMovieEnginePhysicalTargetInterval.plan({
        step,
        revision: member.revision,
        seconds: props.seconds,
        rate: input.rate,
        nativeRate: input.rate * input.substeps!,
        previous: bound.contactTargets[at],
        initial: member.seed.initial,
        targets: fit.targets[member.body.id]!,
    });
  }
  const { fits } = bound.coupling!;
  if (fits[step] === undefined) fits[step] = [];
  fits[step][position] = fit.report;
}
type Body = IAutoMoviePhysicalSimulationInput.IBody;

type Target = IAutoMoviePhysicalSimulationInput.ITarget;

interface ITrackPhysicalCoupledTargetsProps {
  readonly input: IAutoMoviePhysicalSimulationInput.IInput;
  /*
   * Member whose tracking requested the fit.
   */
  readonly body: Body;
  /*
   * That member's sampled target for this substep.
   */
  readonly target: Target;
  readonly bound: IAutoMovieEnginePhysicalBinding;
  readonly step: number;
  /*
   * Native substep time, film seconds.
   */
  readonly seconds: number;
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
