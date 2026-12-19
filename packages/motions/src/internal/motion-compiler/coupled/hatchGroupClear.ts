import { AutoMovieCoreVector3 } from "@automovie/core";

import type { IHumanSequentialConvexConstraint } from "./IHumanSequentialConvexConstraint";
import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";
import { MOTION_CLEARANCE_COEFFICIENT } from "./MOTION_CLEARANCE_COEFFICIENT";
import type { IMotionGroupLayout } from "./IMotionGroupLayout";
import { prepareMotionIterateCache } from "./prepareMotionIterateCache";

/**
 * State shapes that keep a margin at one step as one constraint.
 *
 * `CollisionConstraint::value` sums what every pair lacks of the margin, and
 * `CollisionConstraint::convex` also models each pair within the buffer beyond
 * it (tesseract-robotics/trajopt 23335de0, `trajopt/src/collision_terms.cpp`).
 * A distance grows as the second closest point moves along the normal and the
 * first against it (`CollisionEvaluator::GetGradient`).
 *
 * @param term The margin and the reader of the closest points.
 * @param step The free step.
 * @param layout The group's variables.
 * @returns The constraint.
 */
export function hatchGroupClear(
  term: IMotionGroupTerm.IClear,
  step: number,
  layout: IMotionGroupLayout,
): IHumanSequentialConvexConstraint {
  // The value and the convexification of one iterate read its contacts once,
  // as `CollisionEvaluator::GetContactResultCached` does.
  const seen: ReturnType<
    typeof prepareMotionIterateCache<readonly IMotionGroupTerm.IContact[]>
  > = prepareMotionIterateCache<readonly IMotionGroupTerm.IContact[]>();
  function contacts(
    x: readonly number[],
  ): readonly IMotionGroupTerm.IContact[] {
    return seen(x, (): readonly IMotionGroupTerm.IContact[] =>
      term.closest(layout.place(x, step), step),
    );
  }
  function lacking({ distance }: IMotionGroupTerm.IContact): number {
    return MOTION_CLEARANCE_COEFFICIENT * (term.margin - distance);
  }
  return {
    equality: false,
    g: (x: readonly number[]): readonly number[] => contacts(x).map(lacking),
    linearise: (x: readonly number[]): readonly IHumanSequentialConvexRow[] => {
      const placements: readonly IMotionGroupMember.IPlacement[] =
        layout.place(x, step);
      return contacts(x)
        .filter(
          ({ distance }: IMotionGroupTerm.IContact): boolean =>
            distance <= term.margin + BUFFER,
        )
        .map(
          (contact: IMotionGroupTerm.IContact): IHumanSequentialConvexRow => {
            const rates: Map<number, number[]> = new Map();
            contact.points.forEach(
              (
                end: IMotionGroupTerm.IContactPoint | null,
                side: number,
              ): void => {
                if (end === null) return;
                const toward: number =
                  MOTION_CLEARANCE_COEFFICIENT * (side === 0 ? 1 : -1);
                const twists: ReturnType<
                  IMotionGroupMember.IPlacement["twists"]
                > = placements[end.member]!.twists(end.link);
                const sum: number[] =
                  rates.get(end.member) ?? twists.map((): number => 0);
                rates.set(end.member, sum);
                twists.forEach(
                  (
                    twist: IMotionGroupMember.ITwist | null,
                    variable: number,
                  ): void => {
                    if (twist === null) return;
                    sum[variable]! +=
                      toward *
                      AutoMovieCoreVector3.dot(
                        contact.normal,
                        AutoMovieCoreVector3.add(
                          AutoMovieCoreVector3.cross(twist.angular, end.point),
                          twist.linear,
                        ),
                      );
                  },
                );
              },
            );
            return { value: lacking(contact), ...layout.slopes(step, rates) };
          },
        );
    },
  };
}

/** `CollisionTermInfo::fromJson`'s `safety_margin_buffer`, metres. */
const BUFFER: number = 0.5;
