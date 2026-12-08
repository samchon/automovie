import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { AutoMovieEnginePhysicalCoupledTargetError } from "../../physics/AutoMovieEnginePhysicalCoupledTargetError";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IPhysicalCoupledTargetScheduleDeclaredGroup } from "./IPhysicalCoupledTargetScheduleDeclaredGroup";
import { admitPhysicalCoupledTargetScheduleGroup } from "./admitPhysicalCoupledTargetScheduleGroup";

/**
 * Admit explicit coupled groups on top of the already admitted individual
 * motion inputs. Returns undefined when no output interval requested a group.
 */
export function preparePhysicalCoupledTargetSchedule(
  input: IAutoMoviePhysicalSimulationInput.IInput,
): IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule | undefined {
  const end: number = Math.round(input.duration * input.rate);
  const steps: (IPhysicalCoupledTargetScheduleDeclaredGroup[] | undefined)[] = [];
  for (const body of input.bodies)
    for (const [step, target] of body.targets.entries()) {
      const label: string | undefined = target.coupledGroup;
      if (label === undefined) continue;
      if (step < 1 || step > end || step > input.maximumSteps)
        throw new AutoMovieEnginePhysicalCoupledTargetError({
          step,
          group: label,
          members: [body.id],
          kind: "refused",
          reason: "declaration",
          detail:
            "Expected a coupled group on a positive admitted output step.",
        });
      if (body.mode.kind !== "kinematic" && target.strength === 0)
        throw new AutoMovieEnginePhysicalCoupledTargetError({
          step,
          group: label,
          members: [body.id],
          kind: "refused",
          reason: "membership",
          detail: "An inactive native target cannot request a coupled fit.",
        });
      // The authored label resolves once to the step's group.
      const groups: IPhysicalCoupledTargetScheduleDeclaredGroup[] = steps[step] ?? [];
      const declared: IPhysicalCoupledTargetScheduleDeclaredGroup | undefined = groups.find(
        (group: IPhysicalCoupledTargetScheduleDeclaredGroup): boolean => group.label === label,
      );
      steps[step] =
        declared === undefined
          ? [...groups, { label, bodies: [body] }]
          : groups.map((group: IPhysicalCoupledTargetScheduleDeclaredGroup): IPhysicalCoupledTargetScheduleDeclaredGroup =>
              group === declared
                ? { label, bodies: [...group.bodies, body] }
                : group,
            );
    }
  if (steps.length === 0) return undefined;

  return steps.map(
    (
      groups: IPhysicalCoupledTargetScheduleDeclaredGroup[] | undefined,
      step: number,
    ): IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup[] | undefined =>
      groups
        ?.sort((a: IPhysicalCoupledTargetScheduleDeclaredGroup, b: IPhysicalCoupledTargetScheduleDeclaredGroup): number =>
          compareCodeUnits(a.label, b.label),
        )
        .map(
          ({
            label,
            bodies,
          }: IPhysicalCoupledTargetScheduleDeclaredGroup): IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup =>
            admitPhysicalCoupledTargetScheduleGroup(step, label, bodies),
        ),
  );
}
