import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { AutoMovieEnginePhysicalCoupledTargetError } from "../AutoMovieEnginePhysicalCoupledTargetError";
import { PHYSICAL_COUPLED_RELATIONSHIP_LIMIT } from "./PHYSICAL_COUPLED_RELATIONSHIP_LIMIT";
import { PHYSICAL_TARGET_LIMITS } from "./PHYSICAL_TARGET_LIMITS";
import { physicalContactTargetBones } from "./physicalContactTargetBones";
import { physicalCoupledTargetDependencies } from "./physicalCoupledTargetDependencies";
import type { IAutoMovieEnginePhysicalBinding } from "../IAutoMovieEnginePhysicalBinding";

/*
 * Admit explicit coupled groups on top of the already admitted individual
 * motion inputs. Returns undefined when no output interval requested a group.
 */
export function preparePhysicalCoupledTargetSchedule(
  input: IAutoMoviePhysicalSimulationInput.IInput,
): IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule | undefined {
  const end: number = Math.round(input.duration * input.rate);
  const steps: (IDeclaredGroup[] | undefined)[] = [];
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
      const groups: IDeclaredGroup[] = steps[step] ?? [];
      const declared: IDeclaredGroup | undefined = groups.find(
        (group: IDeclaredGroup): boolean => group.label === label,
      );
      steps[step] =
        declared === undefined
          ? [...groups, { label, bodies: [body] }]
          : groups.map((group: IDeclaredGroup): IDeclaredGroup =>
              group === declared
                ? { label, bodies: [...group.bodies, body] }
                : group,
            );
    }
  if (steps.length === 0) return undefined;

  const profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>> =
    Object.fromEntries(
      input.bodies.map((body: Body): [string, IAutoMoviePhysicalProfile] => [
        body.id,
        body.profile,
      ]),
    );
  return steps.map(
    (
      groups: IDeclaredGroup[] | undefined,
      step: number,
    ): IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup[] | undefined =>
      groups
        ?.sort((a: IDeclaredGroup, b: IDeclaredGroup): number =>
          AutoMovieEngineText.compareCodeUnits(a.label, b.label),
        )
        .map(
          ({
            label,
            bodies,
          }: IDeclaredGroup): IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup =>
            admitGroup(step, label, bodies, profiles),
        ),
  );
}
type Body = IAutoMoviePhysicalSimulationInput.IBody;

type Target = IAutoMoviePhysicalSimulationInput.ITarget;

/*
 * A step's group as its members declare it, in the bodies' order.
 */
interface IDeclaredGroup {
  label: string;
  bodies: Body[];
}

/*
 * Establish the group's fixed identities and count its movable coordinates.
 */
function admitGroup(
  step: number,
  group: string,
  bodies: Body[],
  profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
): IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup {
  bodies.sort((a: Body, b: Body): number =>
    AutoMovieEngineText.compareCodeUnits(a.id, b.id),
  );
  const result: IAutoMovieEnginePhysicalBinding.ICoupledTargetGroup = {
    step,
    group,
    bodies,
    members: bodies.map((body: Body): string => body.id),
  };
  if (bodies.length < 2 ||
    result.members.some(
      (member: string, index: number): boolean =>
        result.members.indexOf(member) !== index,
    ))
    throw new AutoMovieEnginePhysicalCoupledTargetError({
      step,
      group,
      members: result.members,
      kind: "refused",
      reason: "membership",
      detail: "A coupled fit requires at least two distinct active bodies.",
    });

  const members: Parameters<typeof physicalCoupledTargetDependencies>[0] =
    bodies.map(
      (
        body: Body,
      ): Parameters<typeof physicalCoupledTargetDependencies>[0][number] => {
        const target: Target = body.targets[step]!;
        const refusal: string | undefined = unsupportedMember(body, target);
        if (refusal !== undefined)
          throw new AutoMovieEnginePhysicalCoupledTargetError({
            step,
            group,
            members: result.members,
            kind: "refused",
            reason: "membership",
            detail: body.id + ": " + refusal,
          });
        const plan: Parameters<typeof physicalContactTargetBones>[0] = {
          body: body.id,
          profiles,
          bindings: target.bindings ?? [],
          pointBounds: target.pointBounds,
          selfAvoidance: body.selfAvoidance,
        };
        return { body: body.id, bones: physicalContactTargetBones(plan), plan };
      },
    );
  let relationships: number = 0;
  let coordinates: number = 0;
  for (const [index, body] of bodies.entries()) {
    const target: Target = body.targets[step]!;
    const { bones } = members[index]!;
    relationships +=
      (target.bindings?.length ?? 0) + (target.pointBounds?.length ?? 0);
    for (const joint of body.profile.joints)
      if (bones.includes(joint.child))
        for (const axis of joint.axes)
          if (axis.maximum > axis.minimum) coordinates++;
  }
  if (
    relationships > PHYSICAL_COUPLED_RELATIONSHIP_LIMIT ||
    coordinates > PHYSICAL_TARGET_LIMITS.coordinates
  )
    throw new AutoMovieEnginePhysicalCoupledTargetError({
      step,
      group,
      members: result.members,
      kind: "refused",
      reason: "budget",
      detail: "The coupled relationship or coordinate budget was exceeded.",
    });
  if (!physicalCoupledTargetDependencies(members))
    throw new AutoMovieEnginePhysicalCoupledTargetError({
      step,
      group,
      members: result.members,
      kind: "refused",
      reason: "dependency",
      detail: "The group lacks reciprocal adjustable binding receivers.",
    });
  return result;
}

/*
 * Name a member policy the shared fit cannot honour for the whole interval.
 * Native tracking writes balance and support plans during each body's own turn,
 * so a group fit on an earlier member's turn would miss a later member's plans
 * and depend on body order. A contact-triggered release would withdraw a member
 * in the middle of the group.
 */
function unsupportedMember(body: Body, target: Target): string | undefined {
  if (body.releaseOnContact !== undefined)
    return "a coupled member cannot declare a contact-triggered release.";
  if (body.mode.kind === "kinematic") return undefined;
  const children: string[] = body.profile.joints.map(
    (joint: IAutoMoviePhysicalProfile["joints"][number]): string => joint.child,
  );
  const root: string | undefined = body.profile.segments.find(
    (segment: IAutoMoviePhysicalProfile["segments"][number]): boolean =>
      !children.includes(segment.bone),
  )?.bone;
  const nativeRoot: boolean =
    target.dynamicSegments === undefined ||
    (root !== undefined && target.dynamicSegments.includes(root));
  return nativeRoot &&
    (body.balance !== undefined || body.supportTracking !== undefined)
    ? "a coupled member with a native root cannot take balance or support-tracking goals."
    : undefined;
}
