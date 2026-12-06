import type { ITrajectoryArmGoalProps } from "../arm-targeting/ITrajectoryArmGoalProps";

/**
 * Split laid arm spans at one second.
 *
 * A span the second falls inside becomes two. The first ends there, its reach,
 * hold or return cut at that second, and the second starts there with the rest
 * of each phase and the later knots. A hold seed stays with the part whose hold
 * begins at the seed's instant, both parts when the second is that instant. An
 * attached object stays on both. MoveIt Task Constructor divides a pick the same
 * way, attaching the object between the stages before and after the grasp
 * (moveit_task_constructor 8762fae,
 * core/src/stages/modify_planning_scene.cpp:ModifyPlanningScene::attachObjects,
 * BSD-3-Clause).
 */
export function splitWardrobeFootSpans(
  spans: readonly NonNullable<ITrajectoryArmGoalProps["transports"]>[number][],
  at: number,
): NonNullable<ITrajectoryArmGoalProps["transports"]>[number][] {
  return spans.flatMap(
    (span): NonNullable<ITrajectoryArmGoalProps["transports"]>[number][] => {
      if (at <= span.start || span.end <= at) return [span];
      const { hold, knots, ...rest } = span;
      return [
        {
          ...rest,
          ready: Math.min(span.ready, at),
          relax: Math.min(span.relax, at),
          end: at,
          ...(knots === undefined
            ? {}
            : { knots: knots.filter((time: number): boolean => time < at) }),
          ...(hold === undefined || at < span.ready ? {} : { hold }),
        },
        {
          ...rest,
          start: at,
          ready: Math.max(span.ready, at),
          relax: Math.max(span.relax, at),
          ...(knots === undefined
            ? {}
            : { knots: knots.filter((time: number): boolean => time > at) }),
          ...(hold === undefined || at > span.ready ? {} : { hold }),
        },
      ];
    },
  );
}
