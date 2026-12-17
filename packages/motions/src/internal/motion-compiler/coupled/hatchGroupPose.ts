import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import type { IMotionGroupLayout } from "./createMotionGroupLayout";
import { linearisePoseError } from "./linearisePoseError";

/**
 * State two frames that meet at one step as one error for each axis the term
 * does not free.
 *
 * `DynamicCartPoseTermInfo::hatch` omits an axis whose coefficient is at most
 * 1e-5, and `CartPoseTermInfo::hatch` does so for a target at rest
 * (tesseract-robotics/trajopt 23335de0, `trajopt/src/problem_description.cpp`).
 * An error within its tolerance is none and has no slope, as tesseract's
 * `applyTolerances` makes it.
 *
 * @param term The frames, the weights and the tolerances.
 * @param step The free step.
 * @param layout The group's variables.
 * @returns The errors and their linearisation.
 */
export function hatchGroupPose(
  term: IMotionGroupTerm.IPose,
  step: number,
  layout: IMotionGroupLayout,
): {
  g: (x: readonly number[]) => readonly number[];
  linearise: (x: readonly number[]) => readonly IHumanSequentialConvexRow[];
} {
  const { source, target, weights, lower, upper }: IMotionGroupTerm.IPose =
    term;
  const axes: readonly number[] = weights.flatMap(
    (weight: number, axis: number): number[] =>
      Math.abs(weight) > FREED_WEIGHT ? [axis] : [],
  );
  function measure(
    x: readonly number[],
  ): ReturnType<typeof linearisePoseError> {
    const placements: readonly IMotionGroupMember.IPlacement[] = layout.place(
      x,
      step,
    );
    function frame(link: IMotionGroupTerm.ILink): IAutoMovieRigidTransform {
      return AutoMovieCoreRigidTransform.prepareCompose(
        placements[link.member]!.frame(link.link),
      )(link.offset);
    }
    return linearisePoseError(
      target.type === "link" ? frame(target) : target.at(step),
      frame(source),
    );
  }
  function excess(error: readonly number[], axis: number): number {
    return (
      Math.max(0, error[axis]! - (upper?.[axis] ?? 0)) +
      Math.min(0, error[axis]! - (lower?.[axis] ?? 0))
    );
  }
  return {
    g: (x: readonly number[]): readonly number[] => {
      const { error }: ReturnType<typeof measure> = measure(x);
      return axes.map(
        (axis: number): number => weights[axis]! * excess(error, axis),
      );
    },
    linearise: (x: readonly number[]): readonly IHumanSequentialConvexRow[] => {
      const { error, rate }: ReturnType<typeof measure> = measure(x);
      const placements: readonly IMotionGroupMember.IPlacement[] =
        layout.place(x, step);
      const sources: ReturnType<IMotionGroupMember.IPlacement["twists"]> =
        placements[source.member]!.twists(source.link);
      // Each member's six error rates by variable. A member that carries both
      // frames moves both at once.
      const rates: Map<number, readonly (readonly number[])[]> = new Map();
      if (target.type === "link")
        rates.set(
          target.member,
          placements[target.member]!.twists(target.link).map(
            (
              twist: IMotionGroupMember.ITwist | null,
              variable: number,
            ): readonly number[] =>
              rate(
                twist,
                target.member === source.member ? sources[variable]! : null,
              ),
          ),
        );
      if (!rates.has(source.member))
        rates.set(
          source.member,
          sources.map(
            (twist: IMotionGroupMember.ITwist | null): readonly number[] =>
              rate(null, twist),
          ),
        );
      return axes.map((axis: number): IHumanSequentialConvexRow => {
        const value: number = excess(error, axis);
        const within: boolean =
          value === 0 && (lower?.[axis] ?? 0) < (upper?.[axis] ?? 0);
        return {
          value: weights[axis]! * value,
          ...(within
            ? { index: [], slope: [] }
            : layout.slopes(
                step,
                new Map(
                  [...rates].map(
                    ([member, six]: [
                      number,
                      readonly (readonly number[])[],
                    ]): [number, readonly number[]] => [
                      member,
                      six.map(
                        (each: readonly number[]): number =>
                          weights[axis]! * each[axis]!,
                      ),
                    ],
                  ),
                ),
              )),
        };
      });
    },
  };
}

/** The coefficient at or below which `hatch` omits an axis. */
const FREED_WEIGHT: number = 1e-5;
