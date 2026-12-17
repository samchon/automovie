import {
  AutoMovieCoreAnkleDorsiflexion,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMath,
  AutoMovieCoreMotionKeyCurve,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "../body-kinematics/HUMAN_POSTURE_KNEE";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanFootHeadingPitch } from "../foot-support/humanFootHeadingPitch";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { prepareHumanPostureShort } from "../jump/prepareHumanPostureShort";
import { WALK_LEG_ANKLE } from "../locomotion/WALK_LEG_ANKLE";
import { prepareWalkLegLean } from "../locomotion/prepareWalkLegLean";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { HUMAN_SHUFFLE_SEGMENT_TURN } from "./HUMAN_SHUFFLE_SEGMENT_TURN";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFootWindows } from "./IHumanShuffleFootWindows";
import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";
import type { IFoot } from "./prepare-human-shuffle-root/IFoot";

/**
 * Prepare the shuffle root over both ankles.
 *
 * Keep the ankle midpoint's horizontal travel and lower the pelvis at the
 * foot keys to keep both legs within reach. Use any vertical room under that
 * same reach ceiling to open an unloaded ankle. The shared footskate
 * correction gives the ceiling (Kovar, Schreiner and Gleicher 2002).
 */
export function prepareHumanShuffleRoot(
  context: IAutoMovieMotionHumanActionContext,
  shuffle: IHumanShuffle,
  legs: readonly IAutoMovieMotionHumanPreparedLimb[],
  feetWindows: readonly IHumanShuffleFootWindows[],
  ranged?: readonly IAutoMovieMotionHumanPreparedLimb[],
): IAutoMovieResult<IAutoMovieMotionHumanPreparedRoot, IAutoMovieMotionError, null> {
  const times: readonly number[] = [
    shuffle.lift,
    ...legs.flatMap(
      (leg: IAutoMovieMotionHumanPreparedLimb): readonly number[] =>
        leg.position.times,
    ),
    ...(ranged?.flatMap(
      (leg: IAutoMovieMotionHumanPreparedLimb): readonly number[] =>
        leg.position.times,
    ) ?? []),
    shuffle.lift + shuffle.count * shuffle.span,
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        i === 0 || time > all[i - 1]!,
    );
  const feet: readonly IFoot[] = legs.map(
    (leg: IAutoMovieMotionHumanPreparedLimb, index: number): IFoot => {
      const { position, limb }: IAutoMovieMotionHumanPreparedLimb = leg;
      const adjusted: IAutoMovieMotionHumanPreparedLimb = ranged?.[index] ?? leg;
      const side: AutoMovieHumanSide = limb === "leftLeg" ? "left" : "right";
      const windows: readonly IHumanShuffleSpan[] =
        side === shuffle.pivot || (side !== shuffle.first && shuffle.drag)
          ? []
          : feetWindows.find((foot: IHumanShuffleFootWindows): boolean => foot.side === side)!.windows;
      const swinging: (t: number) => IHumanShuffleSpan | undefined =
        AutoMovieCoreKeyframeSearch.prepareFirstContaining(windows);
      const landing: ReadonlySet<number> = new Set(windows.map((
        { end },
      ): number => end));
      return {
        side,
        nominal: prepareReadPreparedVector(position),
        ankle: prepareReadPreparedVector(adjusted.position),
        rotation: prepareReadPreparedRotation(adjusted.rotation),
        unloaded: (t: number): boolean => swinging(t) !== undefined || landing.has(t),
        entered: shuffle.entry[side].ankle,
      };
    },
  );
  // The heading turns on each step's minimum-jerk share as a yaw angle, so a
  // step of a whole turn or more keeps its angle where its end quaternion
  // repeats its start. A step splits into equal sub-spans of at most
  // `HUMAN_SHUFFLE_SEGMENT_TURN` of mean turn; smaller steps keep one span.
  const yawed: ReturnType<typeof AutoMovieCoreMotionKeyCurve.prepare> =
    AutoMovieCoreMotionKeyCurve.prepare(
      Array.from(
        { length: shuffle.count + 1 },
        (_unused: unknown, k: number): AutoMovieCoreMotionKeyCurve.IStopKey => ({
          type: "stop",
          time: shuffle.lift + k * shuffle.span,
          value: shuffle.yaw + shuffle.turn * k,
        }),
      ),
    );
  if (!yawed.success)
    throw new Error(`Invalid shuffle heading: ${yawed.errors[0]!.reason}`);
  const yaw: AutoMovieCoreMotionKeyCurve.IPrepared = yawed.value;
  const headingAt = (t: number): IAutoMovieQuaternion =>
    humanPostureHeading({ ...context.entry.posture, yaw: yaw.at(t) });
  const parts: number = Math.max(
    1,
    Math.ceil(Math.abs(shuffle.turn) / HUMAN_SHUFFLE_SEGMENT_TURN),
  );
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve(
    {
      type: "rotation",
      keys: Array.from(
        { length: shuffle.count * parts + 1 },
        (
          _unused: unknown,
          k: number,
        ): AutoMovieCoreMotionKeyCurve.IRotationKey => {
          const time: number = shuffle.lift + (k * shuffle.span) / parts;
          return { type: "stop", time, value: headingAt(time) };
        },
      ),
    },
    false,
    {
      at: (t: number): readonly number[] => {
        const { x, y, z, w }: IAutoMovieQuaternion = headingAt(t);
        return [x, y, z, w];
      },
    },
  );
  const heading: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(rotation);
  const { posture }: IAutoMovieMotionHumanActionContext["entry"] =
    context.entry;
  const hipOffsets: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    prepareHipJoints(context.body)(
      { x: 0, y: 0, z: 0 },
      AutoMovieCoreQuaternion.identity(),
      posture.joints.hips,
    );
  const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> =
    prepareHumanPostureShort(context.body)(HUMAN_POSTURE_KNEE);
  const leanOf: ReturnType<typeof prepareWalkLegLean> = prepareWalkLegLean(
    context.body,
  );
  const dorsal: number = AutoMovieCoreAnkleDorsiflexion.unloaded -
    WALK_LEG_ANKLE;
  const keys: AutoMovieCoreMotionKeyCurve.IVectorKey[] = [];
  for (const [i, time] of times.entries()) {
    const ankles: IAutoMovieVector3[] = feet.map(
      ({ ankle }: IFoot): IAutoMovieVector3 => ankle(time),
    );
    const nominal: readonly IAutoMovieVector3[] = ranged === undefined
      ? ankles
      : feet.map(({ nominal }: IFoot): IAutoMovieVector3 => nominal(time));
    const root: IAutoMovieVector3 = feet.reduce(
      (
        previous: IAutoMovieVector3,
        { entered }: IFoot,
        j: number,
      ): IAutoMovieVector3 =>
        AutoMovieCoreVector3.addScaled(
          previous,
          AutoMovieCoreVector3.horizontal(
            AutoMovieCoreVector3.subtract(nominal[j]!, entered),
          ),
          0.5,
        ),
      posture.root,
    );
    let y: number = root.y;
    if (i !== 0) {
      const place: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> =
        AutoMovieCoreRigidTransform.preparePoint({
          position: root,
          rotation: heading(time),
        });
      let drop: number = -Infinity;
      const ranged: ((height: number) => number)[] = [];
      for (const [j, { side, rotation, unloaded }] of feet.entries()) {
        const hip: IAutoMovieVector3 = place(hipOffsets[side]);
        const ankle: IAutoMovieVector3 = ankles[j]!;
        const needed: number = short(hip, ankle);
        if (needed === -Infinity)
          return humanValidationFailure(context, [{
            kind: "reach",
            axis: "travel",
            value: shuffle.travel,
            reason: `the ${side} ankle lies beyond its hip's horizontal reach at ${time} s`,
            fix: "take shorter steps",
          }], time, ankle);
        drop = Math.max(drop, needed);
        if (unloaded(time)) {
          const { heading, pitch } = humanFootHeadingPitch(rotation(time));
          const lean: ReturnType<typeof leanOf> = leanOf(heading);
          ranged.push((height: number): number =>
            pitch + lean({ ...hip, y: hip.y + height - root.y }, ankle),
          );
        }
      }
      y -= Math.max(0, drop);
      const highest: number = root.y - drop;
      if (highest > y && ranged.some((test): boolean => test(y) > dorsal)) {
        function excess(height: number): number {
          return Math.max(...ranged.map((test): number => test(height))) -
            dorsal;
        }
        y = excess(highest) >= 0
          ? highest
          : AutoMovieCoreMath.bracketedRoot(excess, y, highest, AutoMovieCoreFilmTolerance.REFINEMENT);
      }
    }
    keys.push({
      type: i === 0 || i === times.length - 1 ? "stop" : "pass",
      time,
      value: { ...root, y },
    });
  }
  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys,
  });
  return {
    success: true,
    value: {
      type: "root",
      start: shuffle.lift,
      end: shuffle.end,
      position,
      rotation,
    },
  };
}
