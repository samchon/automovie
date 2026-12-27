import type { IAutoMovieHumanJointRange } from "@automovie/interface";

import { HUMAN_JOINT_LIMITS } from "./HUMAN_JOINT_LIMITS";
import type { IHumanAngleRange } from "./IHumanAngleRange";
import type { IHumanFlexedCeiling } from "./IHumanFlexedCeiling";
import type { IHumanJointLimits } from "./IHumanJointLimits";

/**
 * The ranges of the joints of one person: the usual ones, with what is stated of this person in
 * their place.
 *
 * A stated range is the widest over all bends. An end that was the widest becomes the stated one,
 * and an end at another bend stays unless the stated one is narrower. The limit of flexion and
 * abduction together never stops a stated angle alone.
 *
 * A row for a joint without a usual range, or for an axis that does not turn, says nothing here.
 * The reading of the parameters tells it.
 *
 * @returns The usual table itself where nothing is stated.
 */
export function humanJointLimits(
  ranges: readonly IAutoMovieHumanJointRange[] = [],
): Readonly<Partial<Record<string, IHumanJointLimits>>> {
  const own: readonly (readonly [string, IHumanJointLimits])[] = ranges.flatMap((
    { joint, ...stated },
  ) => {
    const usual: IHumanJointLimits | undefined = HUMAN_JOINT_LIMITS[joint];
    return usual ? [[joint, state(usual, stated)] as const] : [];
  });
  return own.length === 0
    ? HUMAN_JOINT_LIMITS
    : { ...HUMAN_JOINT_LIMITS, ...Object.fromEntries(own) };
}

function state(
  usual: IHumanJointLimits,
  stated: Omit<IAutoMovieHumanJointRange, "joint">,
): IHumanJointLimits {
  const abduction = narrow(
    usual.abduction,
    usual.abductionFlexed,
    stated.abduction,
  );
  const twist = narrow(usual.twist, usual.twistFlexed, stated.twist);
  const { swingDeg } = usual;
  return {
    ...usual,
    flexion: narrow(usual.flexion, null, stated.flexion).range,
    abduction: abduction.range,
    ...(abduction.flexed && { abductionFlexed: abduction.flexed }),
    twist: twist.range,
    ...(twist.flexed && { twistFlexed: twist.flexed }),
    ...(swingDeg !== undefined && swingDeg !== null && {
      swingDeg: Math.max(
        swingDeg,
        ...[stated.flexion, stated.abduction].flatMap((one) => one ? [-one.min, one.max] : []),
      ),
    }),
    stated,
  };
}

/** The range of an axis and the one that it has with the joint bent, both within the stated one. */
function narrow(
  range: IHumanAngleRange | null,
  flexed: IHumanFlexedCeiling | null | undefined,
  stated: IHumanAngleRange | undefined,
): {
  readonly range: IHumanAngleRange | null;
  readonly flexed: IHumanFlexedCeiling | null | undefined;
} {
  if (range === null || stated === undefined) return { range, flexed };
  const greatest: number = Math.max(range.max, flexed?.max ?? range.max);
  const lowest: number = Math.min(range.min, flexed?.min ?? range.min);
  const max = (end: number): number => end === greatest
    ? stated.max
    : Math.min(end, stated.max);
  const min = (end: number): number => end === lowest
    ? stated.min
    : Math.max(end, stated.min);
  return {
    range: { min: min(range.min), max: max(range.max) },
    flexed: flexed && {
      ...flexed,
      max: max(flexed.max),
      ...(flexed.min !== undefined && { min: min(flexed.min) }),
    },
  };
}
