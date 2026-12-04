import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { WALK_LEG_ANKLE } from "../../compose/locomotion/WALK_LEG_ANKLE";
import { prepareWalkLegLean } from "../../compose/locomotion/prepareWalkLegLean";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";
import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleFootWindows } from "./IHumanShuffleFootWindows";
import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";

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
): IAutoMovieMotionHumanPreparedRoot {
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
        AutoMovieEngineKeyframeSearch.prepareFirstContaining(windows);
      const landing: ReadonlySet<number> = new Set(windows.map(({ end }): number => end));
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
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: Array.from(
      { length: shuffle.count + 1 },
      (
        _unused: unknown,
        k: number,
      ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time: shuffle.lift + k * shuffle.span,
        value: humanPostureHeading({
          ...context.entry.posture,
          yaw: shuffle.yaw + shuffle.turn * k,
        }),
      }),
    ),
  });
  const heading: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(rotation);
  const { posture }: IAutoMovieMotionHumanActionContext["entry"] =
    context.entry;
  const hipOffsets: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    prepareHipJoints(context.body)(
      { x: 0, y: 0, z: 0 },
      AutoMovieEngineQuaternion.identity(),
      posture.joints.hips,
    );
  const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> =
    prepareHumanPostureShort(context.body)(HUMAN_POSTURE_KNEE);
  const leanOf: ReturnType<typeof prepareWalkLegLean> = prepareWalkLegLean(
    context.body,
  );
  const dorsal: number = AutoMovieEngineAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE;
  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => {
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
            AutoMovieEngineVector3.addScaled(
              previous,
              AutoMovieEngineVector3.horizontal(
                AutoMovieEngineVector3.subtract(nominal[j]!, entered),
              ),
              0.5,
            ),
          posture.root,
        );
        let y: number = root.y;
        if (i !== 0) {
          const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
            AutoMovieEngineRigidTransform.preparePoint({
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
              throw new AutoMovieMotionHumanRefusal({
                kind: "reach",
                axis: "travel",
                value: shuffle.travel,
                reason: `the ${side} ankle lies beyond its hip's horizontal reach at ${time} s`,
                fix: "take shorter steps",
              });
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
            const excess = (height: number): number =>
              Math.max(...ranged.map((test): number => test(height))) - dorsal;
            y = excess(highest) >= 0
              ? highest
              : AutoMovieEngineMath.bracketedRoot(excess, y, highest, AutoMovieEngineFilmTolerance.REFINEMENT);
          }
        }
        return {
          type: i === 0 || i === times.length - 1 ? "stop" : "pass",
          time,
          value: { ...root, y },
        };
      },
    ),
  });
  return {
    type: "root",
    start: shuffle.lift,
    end: shuffle.end,
    position,
    rotation,
  };
}

/*
 * An ankle track that the root has to reach.
 */
interface IFoot {
  side: AutoMovieHumanSide;

  /** The nominal ankle drives horizontal travel and the ranged ankle sets height. */
  nominal: (t: number) => IAutoMovieVector3;
  ankle: (t: number) => IAutoMovieVector3;

  /** The foot's nominal rotation, and the swing window that frees it. */
  rotation: (t: number) => IAutoMovieQuaternion;
  unloaded: (t: number) => boolean;

  /* Its ankle as the action is entered. */
  entered: IAutoMovieVector3;
}
