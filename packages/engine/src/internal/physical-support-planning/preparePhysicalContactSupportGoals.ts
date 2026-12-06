import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalContactSupportRows,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  physicalSupportIdentity,
} from "../physical-balance/physicalSupportIdentity";
import {
  preparePhysicalShapeBoundsLowest,
} from "../physical-bounds/preparePhysicalShapeBoundsLowest";
import {
  preparePhysicalRecoveryLimbSwing,
} from "../physical-recovery-steps/preparePhysicalRecoveryLimbSwing";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import type {
  IPhysicalContactSupportGoalsLimb,
} from "./IPhysicalContactSupportGoalsLimb";
import type {
  IPhysicalContactSupportGoalsPattern,
} from "./IPhysicalContactSupportGoalsPattern";
import { length } from "../vectors/vector3";
import { preparePhysicalRecoverySupportGoalsCompute } from "../physical-push-recovery/preparePhysicalRecoverySupportGoalsCompute";
import { subtract } from "../vectors/vector3";

export function preparePhysicalContactSupportGoals(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  floor: number,
  tolerance: number,
  rate: number,
): (
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  t: number,
  step: number,
  state?: IAutoMoviePhysicalRecoveryState,
) => IAutoMoviePhysicalContactSupportRows.ISupport[] {
  const balance: IAutoMovieFootfallPattern | undefined =
    body.balance?.pattern;
  const tracked: IAutoMovieFootfallPattern | undefined =
    body.supportTracking?.pattern;
  const names: string[] = [balance, tracked].flatMap((pattern) =>
    (pattern?.limbs ?? []).map(physicalSupportIdentity),
  );
  function preparePattern(
    pattern: IAutoMovieFootfallPattern | undefined,
  ): readonly IPhysicalContactSupportGoalsPattern[] {
    if (pattern === undefined) return [];
    return [
      {
        pattern,
        compute: preparePhysicalRecoverySupportGoalsCompute(
          body,
          pattern,
        ),
        balanced: pattern === balance,
        limbs: pattern.limbs.map((limb): IPhysicalContactSupportGoalsLimb => {
          const contacts: readonly string[] = limb.contacts ?? [limb.bone];
          return {
            limb,
            contacts,
            identity: names.indexOf(physicalSupportIdentity(limb)),
            point: preparePhysicalSupportPoint(
              limb.localPoint,
            ),
            witnesses: (limb.floorPoints ?? []).map((witness) => ({
              bone: witness.bone,
              point: preparePhysicalSupportPoint(
                witness.localPoint,
              ),
            })),
            shapes: body.profile.segments
              .filter((segment: IAutoMoviePhysicalSegment): boolean =>
                contacts.includes(segment.bone),
              )
              .flatMap((segment: IAutoMoviePhysicalSegment) =>
                segment.shapes.map((shape: IAutoMoviePhysicalShape) => ({
                  bone: segment.bone,
                  bounds:
                    preparePhysicalShapeBoundsLowest(shape),
                })),
              ),
            swing:
              preparePhysicalRecoveryLimbSwing(
                limb.bone,
              ),
          };
        }),
      },
    ];
  }
  const alone: readonly IPhysicalContactSupportGoalsPattern[] =
    preparePattern(tracked);
  const balanced: readonly IPhysicalContactSupportGoalsPattern[] = [
    ...preparePattern(balance),
    ...alone,
  ];
  return (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    t: number,
    step: number,
    state?: IAutoMoviePhysicalRecoveryState,
  ): IAutoMoviePhysicalContactSupportRows.ISupport[] => {
  /*
   * Preserve original enabled endpoint promises and explicitly stationary support
   * patches. Recovery goals come from the declared trajectory, never an unmet
   * fitted pose; moving or reserved endpoints retain XYZ without a planted-plane
   * claim.
   */
    const result: IAutoMoviePhysicalContactSupportRows.ISupport[] = [];
    const identities: number[] = [];
    for (const { compute, balanced: own, limbs } of state
      ? balanced
      : alone) {
      const goals: Record<string, IAutoMovieVector3> = compute(
        target,
        state,
        t,
      );
      for (const {
      limb,
      contacts,
      identity,
      point: pointOf,
      witnesses,
      shapes,
      swing,
    } of limbs) {
        if (!own && (target.supportStrength?.[limb.bone] ?? 0) <= 0) continue;
        if (identities.includes(identity)) continue;
        identities.push(identity);
        const point: IAutoMovieVector3 = goals[limb.bone]!;
        const previous: IAutoMovieVector3 = pointOf(
          body.targets[Math.max(0, step - 1)]!.segments[limb.bone]!,
        );
        const authored: IAutoMovieVector3 = pointOf(
          target.segments[limb.bone]!,
        );
        const stationary: boolean =
        length(subtract(authored, previous)) * rate <=
        64 * Number.EPSILON * Math.max(1, length(authored) * rate);
        const shift: IAutoMovieVector3 = subtract(
          point,
          authored,
        );
        const height: number = witnesses.length
        ? Math.max(
            ...witnesses.map((witness): number =>
              Math.abs(
                witness.point(target.segments[witness.bone]!).y +
                  shift.y -
                  floor,
              ),
            ),
          )
        : Math.abs(
            Math.min(
              ...shapes.map(
                ({ bone, bounds }): number =>
                  bounds(target.segments[bone]!) + shift.y,
              ),
            ) - floor,
          );
        result.push({
        bone: limb.bone,
        localPoint: limb.localPoint,
        point,
        ...(stationary &&
        height <= tolerance &&
        !target.unavailableSupports?.includes(limb.bone) &&
        swing(state) === undefined
          ? { patch: { contacts, floorPoints: limb.floorPoints, floor } }
          : {}),
      });
      }
    }
    return result;
  };
}
