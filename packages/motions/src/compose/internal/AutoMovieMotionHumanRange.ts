import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanRangeLevel,
  AutoMovieMotionHumanRangeShareAmount,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRange,
  IAutoMovieMotionHumanRangeExplicit,
  IAutoMovieMotionHumanRangeLevelSource,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Amounts by level: how far a joint turns as a share of its range of motion,
 * how far the trunk leans as a share of the reach's lean limit, and how far the
 * root shifts as a share of the stature.
 *
 * A law states `"light"` neck flexion and the joint's own range supplies the
 * degrees, so one word fits a neck and a knee: a level is a share of the
 * distance from the joint's rest (0 degrees) to the limit of the named motion
 * in `AutoMovieEngineDefaultHumanoidRom`. The limit a motion reads:
 *
 * | Motion      | Limit           |
 * | ----------- | --------------- |
 * | `flexion`   | `flexion.max`   |
 * | `extension` | `flexion.min`   |
 * | `abduction` | `abduction.max` |
 * | `adduction` | `abduction.min` |
 * | `external`  | `twist.max`     |
 * | `internal`  | `twist.min`     |
 *
 * The result is signed as the posture's clinical angles are, so an extension is
 * negative.
 *
 * An amount has three rungs: a level, a level with a scale in [0.5, 1.5], or
 * explicit degrees (a magnitude, signed by the motion) with their source.
 */
export namespace AutoMovieMotionHumanRange {
  /*
   * The levels of AutoMovieMotionHumanRangeLevel, as data.
   */
  export const LEVEL_NAMES = [
    "slight",
    "light",
    "half",
    "deep",
    "full",
  ] as const satisfies readonly NonNullable<AutoMovieMotionHumanRangeLevel>[];

  /*
   * The share of each level (provisional; checked by the fit of the gesture
   * amplitudes and the reaction sizes that were converted onto them, listed in
   * the campaign's pull request).
   */
  export const LEVELS: Readonly<
    Record<AutoMovieMotionHumanRangeLevel, number>
  > = {
    slight: 0.1,
    light: 0.25,
    half: 0.5,
    deep: 0.75,
    full: 0.9,
  };

  /*
   * The motions of IAutoMovieMotionHumanRange.Motion, as data.
   */
  export const MOTIONS = [
    "flexion",
    "extension",
    "abduction",
    "adduction",
    "external",
    "internal",
  ] as const satisfies readonly NonNullable<IAutoMovieMotionHumanRange.Motion>[];

  /*
   * The share of a level, scaled or not.
   * Parameter input: A level, or a level with a scale.
   * Returns: The share, in (0, 1].
   * When the scale lies outside [0.5, 1.5] or the scaled share
   * exceeds 1.
   */
  export function share(input: AutoMovieMotionHumanRangeShareAmount): number {
    const amount: IAutoMovieMotionHumanRange.IAmountSource = admitAmount(input);
    if (amount.type === "explicit")
      throw new Error("A range share needs a level or a scaled level");
    return shareOf(amount);
  }

  /*
   * The clinical degrees of a joint's motion by an amount.
   * Parameter bone: The joint.
   * Parameter motion: The motion.
   * Parameter input: The amount, on any rung.
   * Returns: Signed degrees, as the posture's clinical angles are.
   * When the joint has no range, the motion's axis is locked or
   * has no room, explicit degrees are negative or past the limit, or an
   * explicit source is empty.
   */
  export function degrees(
    bone: AutoMovieHumanoidBone,
    motion: IAutoMovieMotionHumanRange.Motion,
    input: IAutoMovieMotionHumanRange.Amount,
  ): number {
    const end: number | null = limit(bone, motion);
    if (end === null) throw new Error(`${bone} has no range in ${motion}`);
    const amount: IAutoMovieMotionHumanRange.IAmountSource = admitAmount(input);
    if (amount.type !== "explicit") return shareOf(amount) * end;
    checked(amount, Math.abs(end), `${bone} ${motion}`);
    return Math.sign(end) * amount.degrees;
  }

  /*
   * The signed limit a motion of a joint reads.
   * Parameter bone: The joint.
   * Parameter motion: The motion.
   * Returns: Signed degrees, or null when the joint has no range, the motion's
   * axis is locked or the limit is 0.
   */
  export function limit(
    bone: AutoMovieHumanoidBone,
    motion: IAutoMovieMotionHumanRange.Motion,
  ): number | null {
    const joint: IAutoMovieJointConstraint | undefined =
      AutoMovieEngineDefaultHumanoidRom[bone];
    if (joint === undefined) return null;
    const axis: IAutoMovieAngleRange | null =
      motion === "flexion" || motion === "extension"
        ? joint.flexion
        : motion === "abduction" || motion === "adduction"
          ? joint.abduction
          : joint.twist;
    if (axis === null) return null;
    const end: number =
      motion === "flexion" || motion === "abduction" || motion === "external"
        ? axis.max
        : axis.min;
    return end === 0 ? null : end;
  }

  /*
   * The trunk's lean by an amount: a share of the reach's lean limit.
   * Parameter input: The amount, on any rung.
   * Returns: Degrees, not negative.
   * When explicit degrees are negative or past the limit, or an
   * explicit source is empty.
   */
  export function lean(input: IAutoMovieMotionHumanRange.Amount): number {
    const end: number = AutoMovieMotionHumanReach.LEAN_LIMIT;
    const amount: IAutoMovieMotionHumanRange.IAmountSource = admitAmount(input);
    if (amount.type !== "explicit") return shareOf(amount) * end;
    checked(amount, end, "the trunk's lean");
    return amount.degrees;
  }

  /*
   * A root shift as a share of the stature.
   * Parameter body: The body.
   * Parameter share: The share of the stature.
   * Returns: Metres.
   */
  export function shift(
    body: Pick<IAutoMovieMotionHumanBody, "measure">,
    share: number,
  ): number {
    return share * body.measure.stature;
  }
}

/*
 * The tagged source of an amount. A level name is the shorthand of the level
 * form, and untagged scaled and explicit amounts predate the tag; the type
 * gives each the other's fields as `never`, so its `level` tells them apart.
 */
function admitAmount(
  input: IAutoMovieMotionHumanRange.Amount,
): IAutoMovieMotionHumanRange.IAmountSource {
  if (typeof input === "string") return { type: "level", level: input };
  if (input.type !== undefined) return input;
  return input.level === undefined
    ? { type: "explicit", degrees: input.degrees, source: input.source }
    : { type: "scaled", level: input.level, scale: input.scale };
}

function shareOf(amount: IAutoMovieMotionHumanRangeLevelSource): number {
  const { LEVELS, LEVEL_NAMES }: typeof AutoMovieMotionHumanRange =
    AutoMovieMotionHumanRange;
  if (amount.type === "level") return LEVELS[amount.level];
  if (amount.scale < 0.5 || amount.scale > 1.5) {
    const next: AutoMovieMotionHumanRangeLevel | undefined =
      LEVEL_NAMES[
        LEVEL_NAMES.indexOf(amount.level) + (amount.scale > 1 ? 1 : -1)
      ];
    throw new Error(
      `A scale of ${amount.scale} on ${amount.level} lies outside [0.5, 1.5]; ${
        next === undefined ? "state explicit degrees" : `use the level ${next}`
      }`,
    );
  }
  const scaled: number = LEVELS[amount.level] * amount.scale;
  if (scaled > 1)
    throw new Error(
      `${amount.level} scaled by ${amount.scale} exceeds the whole range`,
    );
  return scaled;
}

/*
 * Refuses explicit degrees that are unsourced, negative or past a limit.
 */
function checked(
  amount: IAutoMovieMotionHumanRangeExplicit,
  most: number,
  what: string,
): void {
  if (amount.source.trim() === "")
    throw new Error("Explicit degrees state their source");
  AutoMovieMotionHumanRefusal.Bound.within(what, amount.degrees, 0, most, "degrees");
}
