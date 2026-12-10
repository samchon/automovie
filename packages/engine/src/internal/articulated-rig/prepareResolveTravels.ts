import type { IArticulatedJoint } from "./IArticulatedJoint";
import type { IPreparedArticulation } from "./IPreparedArticulation";
import type { ITravelCoupling } from "./ITravelCoupling";
import type { ITravelJoint } from "./ITravelJoint";
import type { ITravels } from "./ITravels";
import { prepareApplyCoupling } from "./prepareApplyCoupling";
import { prepareInvertCoupling } from "./prepareInvertCoupling";

/**
 * Prepare every one-axis joint's value: given travels first, reversible followers
 * turned into their leaders' values in the order the caller gave them, then
 * couplings in dependency order, and every value checked against its limit. A
 * follower named without a reversible coupling, or a leader given and derived
 * differently, is refused.
 */
export function prepareResolveTravels<Bone extends string>(
  resolution: readonly number[],
  ordered: readonly IPreparedArticulation<Bone>[],
  names: readonly Bone[],
  leaders: readonly number[],
  holders: readonly number[],
): ITravels {
  const joints: readonly ITravelJoint[] = resolution.flatMap(
    (at: number): ITravelJoint[] => {
      const joint: IArticulatedJoint = ordered[at]!.joint;
      if (joint.type === "fixed" || joint.type === "spherical") return [];
      return [
        {
          at,
          limit: joint.limit,
          coupling:
            joint.coupling === null
              ? null
              : {
                  leader: leaders[at]!,
                  apply: prepareApplyCoupling(joint.coupling),
                  invert:
                    joint.coupling.reversible === true
                      ? prepareInvertCoupling(joint.coupling)
                      : null,
                },
          interlock:
            joint.interlock === null
              ? null
              : {
                  at: holders[at]!,
                  by: joint.interlock.by,
                  free: joint.interlock.free,
                },
        },
      ];
    },
  );
  const placed: (ITravelJoint | undefined)[] = [];
  for (const joint of joints) placed[joint.at] = joint;
  return (
    travels: readonly (number | undefined)[],
    order: readonly number[],
  ): (number | undefined)[] => {
    const given: (number | undefined)[] = [...travels];
    for (const at of order) {
      const coupling: ITravelCoupling | null = placed[at]!.coupling;
      if (coupling === null) continue;
      if (coupling.invert === null)
        throw new RangeError(
          `Articulated ${names[at]} is coupled and cannot be set directly`,
        );
      const derived: number = coupling.invert(travels[at]!);
      const known: number | undefined = given[coupling.leader];
      if (
        known !== undefined &&
        known !== derived &&
        travels[coupling.leader] !== undefined
      )
        throw new RangeError(
          `Articulated ${names[at]} and its leader ${names[coupling.leader]} conflict`,
        );
      given[coupling.leader] = derived;
    }
    const values: (number | undefined)[] = [];
    for (const { at, limit, coupling } of joints) {
      const value: number =
        coupling === null
          ? (given[at] ?? 0)
          : coupling.apply(values[coupling.leader]!);
      if (limit !== null && (value < limit.min || value > limit.max))
        throw new RangeError(
          `Articulated ${names[at]} value ${value} violates its declared range [${limit.min}, ${limit.max}]`,
        );
      values[at] = value;
    }
    // An interlocked joint moves only while its holder lies in its free range.
    for (const { at, interlock } of joints) {
      if (interlock === null || values[at] === 0) continue;
      const held: number = values[interlock.at] ?? 0;
      if (held < interlock.free.min || held > interlock.free.max)
        throw new RangeError(
          `Articulated ${names[at]} is locked: ${interlock.by} at ${held} lies outside its free range [${interlock.free.min}, ${interlock.free.max}]`,
        );
    }
    return values;
  };
}
