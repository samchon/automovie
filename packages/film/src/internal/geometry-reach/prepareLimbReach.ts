import {
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRandom,
  AutoMovieGeometryRigOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareRigPose } from "../geometry-actor-reader/prepareRigPose";
import type { ILimbReach } from "./ILimbReach";
import { solveDampedStep } from "./solveDampedStep";

const FIELDS = ["flexion", "abduction", "twist"] as const;

/**
 * Starts after the authored pose; a descent finds only the nearest minimum.
 * More starts find more, and none of them proves that a point is out of reach.
 */
const RESTARTS: number = 12;

/** Steps of one descent. It normally stops long before by gaining nothing. */
const STEPS: number = 100;

/** Degrees between the two poses that give one column of the Jacobian. */
const DIFFERENCE: number = 1e-3;

/**
 * Prepare how near the end of one limb comes to a point.
 *
 * The limb's base stays where the pose puts it. From there the joints of the
 * limb move by damped least squares, inside the ranges the rig declares, until
 * the end no longer comes nearer. The first start is the authored pose, so a
 * point the pose already holds is reached without a search. The other starts
 * are fixed draws from the ranges, so the answer repeats.
 *
 * @param limb Joints in order from the base to the end, at least one.
 * @param tip The point to bring near, in the frame of the last joint.
 * @returns A reader of model points in metres for a pose.
 */
export function prepareLimbReach(
  skeleton: IAutoMovieSkeleton,
  limb: readonly IAutoMovieBone[],
  tip: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): (
  pose: IAutoMoviePose,
) => (target: IAutoMovieVector3, tolerance: number) => ILimbReach {
  const names: IAutoMovieBone["bone"][] = limb.map((item) => item.bone);
  const placeEnd = prepareRigPose(skeleton, [names[names.length - 1]!]);
  const placeBase = prepareRigPose(skeleton, [names[0]!]);
  const clamp =
    AutoMovieGeometryRigOperations.prepareClampJointToSkeleton(skeleton).values;
  const lengths: number[] = [
    ...limb.slice(1).map((item) => item.rest.translation),
    tip,
  ].map(AutoMovieGeometryVector3.length);
  const total: number = lengths.reduce((sum, item) => sum + item, 0);
  const longest: number = Math.max(0, ...lengths);
  // @todo `IAutoMovieBone` declares no rest angle, so only a human's joints have
  // one other than zero. Once a joint declares its own, it is read here.
  const neutral: number[] = names.flatMap((name) =>
    FIELDS.map((field) => AutoMovieHumanoidRestFrame[name]?.[field]?.neutral ?? 0),
  );
  const ranges: IAutoMovieAngleRange[] = limb.flatMap((item) => {
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieGeometryJointRomOperations.readJointRomConstraint(
        item.bone,
        item.constraint,
      );
    return FIELDS.map((field): IAutoMovieAngleRange =>
      constraint === null
        ? { min: -180, max: 180 }
        : (constraint[field] ?? { min: 0, max: 0 }),
    );
  });
  const random = AutoMovieGeometryRandom.createRandom("limb-reach");
  const starts: number[][] = Array.from({ length: RESTARTS }, (_, start) =>
    ranges.map(
      ({ min, max }, index) =>
        min + (max - min) * random.float(start * ranges.length + index),
    ),
  );

  function jointsOf(angles: readonly number[]): IAutoMovieJointPose[] {
    return names.map((bone, index) => ({
      bone,
      flexion: angles[3 * index]!,
      abduction: angles[3 * index + 1]!,
      twist: angles[3 * index + 2]!,
    }));
  }

  function inside(angles: readonly number[]): number[] {
    return names.flatMap((name, index) => {
      const joint: IAutoMovieJointPose = clamp(
        name,
        angles[3 * index]!,
        angles[3 * index + 1]!,
        angles[3 * index + 2]!,
      );
      return FIELDS.map((field, axis) => {
        const rest: number = neutral[3 * index + axis]!;
        return joint[field] ?? rest;
      });
    });
  }

  return (pose) => {
    const others: IAutoMovieJointPose[] = pose.joints.filter(
      (joint) => names.includes(joint.bone) === false,
    );
    const base: IAutoMovieVector3 = placeBase({ ...pose, root: null })[0]!
      .worldPosition;
    const authored: number[] = names.flatMap((name, index) => {
      const joint: IAutoMovieJointPose | undefined = pose.joints.find(
        (item) => item.bone === name,
      );
      return FIELDS.map((field, axis) => {
        const rest: number = neutral[3 * index + axis]!;
        return joint?.[field] ?? rest;
      });
    });
    function place(angles: readonly number[]): IAutoMovieVector3 {
      const end: IAutoMovieResolvedBone = placeEnd({
        ...pose,
        root: null,
        joints: [...others, ...jointsOf(angles)],
      })[0]!;
      return AutoMovieGeometryVector3.add(
        end.worldPosition,
        AutoMovieGeometryQuaternion.rotateVector(end.worldRotation, tip),
      );
    }

    function descend(
      start: readonly number[],
      target: IAutoMovieVector3,
      enough: number,
      gain: number,
    ): number {
      let angles: number[] = inside(start);
      let end: IAutoMovieVector3 = place(angles);
      let gap: number = AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(target, end),
      );
      let damping: number = 1e-2;
      for (let step: number = 0; step < STEPS && gap > enough; ++step) {
        const columns: IAutoMovieVector3[] = angles.map((_, index) => {
          const moved: IAutoMovieVector3 = place(
            angles.map((angle, at) => (at === index ? angle + DIFFERENCE : angle)),
          );
          return AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.subtract(moved, end),
            1 / DIFFERENCE,
          );
        });
        const error: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          target,
          end,
        );
        let better: { angles: number[]; end: IAutoMovieVector3; gap: number } | null =
          null;
        // A refused step is tried again shorter. Past this damping it is far
        // below the difference that built the Jacobian.
        while (better === null && damping < 1e6) {
          const next: number[] = stepInside(angles, columns, error, damping);
          const nextEnd: IAutoMovieVector3 = place(next);
          const nextGap: number = AutoMovieGeometryVector3.length(
            AutoMovieGeometryVector3.subtract(target, nextEnd),
          );
          if (nextGap < gap) better = { angles: next, end: nextEnd, gap: nextGap };
          else damping *= 4;
        }
        if (better === null) return gap;
        const gained: number = gap - better.gap;
        angles = better.angles;
        end = better.end;
        gap = better.gap;
        damping = Math.max(1e-9, damping / 4);
        if (gained < gain) return gap;
      }
      return gap;
    }

    // A joint that its range stops takes no further part in this step, so the
    // free joints make up for it.
    function stepInside(
      angles: readonly number[],
      columns: readonly IAutoMovieVector3[],
      error: IAutoMovieVector3,
      damping: number,
    ): number[] {
      const free: boolean[] = angles.map(() => true);
      for (;;) {
        const change: number[] = solveDampedStep(columns, free, error, damping);
        const next: number[] = inside(
          angles.map((angle, index) => angle + change[index]!),
        );
        let stopped: boolean = false;
        for (let index: number = 0; index < free.length; ++index)
          if (
            free[index] === true &&
            change[index] !== 0 &&
            Math.abs(next[index]! - angles[index]!) <
              1e-6 * Math.abs(change[index]!)
          ) {
            free[index] = false;
            stopped = true;
          }
        if (stopped === false) return next;
      }
    }

    return (target, tolerance) => {
      const distance: number = AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.subtract(target, base),
      );
      // The ends of a chain of fixed lengths fill the shell between its
      // straight length and what its longest link exceeds the others by.
      const lengthGap: number = Math.max(
        0,
        distance - total,
        2 * longest - total - distance,
      );
      const enough: number = lengthGap + tolerance;
      let gap: number = descend(authored, target, enough, tolerance / 10);
      for (const start of starts) {
        if (gap <= enough) break;
        gap = Math.min(gap, descend(start, target, enough, tolerance / 10));
      }
      return { gap, lengthGap };
    };
  };
}
