import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import type { PhysicalCoupledTargetScheduleBody } from "./PhysicalCoupledTargetScheduleBody";
import type { PhysicalCoupledTargetScheduleTarget } from "./PhysicalCoupledTargetScheduleTarget";

/**
 * Name a member policy the shared fit cannot honour for the whole interval.
 * Native tracking writes balance and support plans during each body's own turn,
 * so a group fit on an earlier member's turn would miss a later member's plans
 * and depend on body order. A contact-triggered release would withdraw a member
 * in the middle of the group.
 */
export function unsupportedPhysicalCoupledTargetScheduleMember(
  body: PhysicalCoupledTargetScheduleBody,
  target: PhysicalCoupledTargetScheduleTarget,
): string | undefined {
  if (body.releaseOnContact !== undefined)
    return "a coupled member cannot declare a contact-triggered release.";
  if (body.mode.kind === "kinematic") return undefined;
  const children: string[] = body.profile.joints.map(
    (joint: IAutoMoviePhysicalProfile["joints"][number]): string => joint.child,
  );
  const root: string | undefined = body.profile.segments.find(
    (segment: IAutoMoviePhysicalProfile["segments"][number]): boolean =>
      !children.includes(segment.bone),
  )?.bone;
  const nativeRoot: boolean =
    target.dynamicSegments === undefined ||
    (root !== undefined && target.dynamicSegments.includes(root));
  return nativeRoot &&
    (body.balance !== undefined || body.supportTracking !== undefined)
    ? "a coupled member with a native root cannot take balance or support-tracking goals."
    : undefined;
}
