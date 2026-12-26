import type { IAutoMovieResolvedPose, IAutoMovieRigidTransform } from "@automovie/interface";

import { directionsBetween } from "../frame-moving/directionsBetween";
import { relativeTo } from "../frame-moving/relativeTo";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { SETTLED } from "../pose-solve/SETTLED";
import type { IRootSection } from "../root-carrying/IRootSection";
import type { IHung } from "./IHung";
import type { IPosedTarget } from "./IPosedTarget";
import { bearingLink } from "./bearingLink";
import { placeBearer } from "./placeBearer";

/**
 * List the sections in which a body only rides on the link that bears it.
 *
 * At each target of such a section the body hangs on the link as it did when the section began. So no way of its own
 * leads it there. One in the world would be straight while the link swings around it, and would leave the hold between
 * two targets that both meet it. Where a target moves the body on its bearer, all of the section keeps its way.
 *
 * @param sections Those of the roots, with what gives them their places.
 * @param targets With their poses.
 */
export function listRides(
  { passes, staging }: Pick<ITimed, "staging"> & { readonly passes: Pick<IPasses, "sweepTree"> },
  sections: readonly IRootSection[],
  targets: readonly ILedPose[],
): readonly IRootSection[] {
  const { distance, angle } = staging.staging.tolerance;
  return sections.filter((section): boolean => {
    const { body, interval: { start, end } } = section;
    const on: IHung["on"] | null = bearingLink(staging, section);
    if (on === null) return false;
    const led: readonly ILedPose[] = targets.filter((one) =>
      start < one.second && one.second <= end && one.laid.some((unknown) => unknown.body === body && unknown.root));
    const hangs = ({ knot: { pose } }: ILedPose):IAutoMovieRigidTransform | null => {
      const own: IAutoMovieResolvedPose.IBody | undefined = pose.bodies.find((one) => one.body === body);
      const bearer: IAutoMovieRigidTransform | null = placeBearer(staging, passes.sweepTree, pose, on);
      return own === undefined || bearer === null ? null : relativeTo(bearer, own.root);
    };
    const opening: ILedPose | undefined =led.length === 0 ? undefined : targets.find(({ second }) => second === start);
    const first: IAutoMovieRigidTransform | null = opening === undefined ? null : hangs(opening);
    return first !== null && led.every((one) => {
      const now: IAutoMovieRigidTransform | null = hangs(one);
      return now !== null &&
        directionsBetween(first, now).every((by, axis) => Math.abs(by) <= SETTLED * (axis < 3 ? distance : angle));
    });
  });
}

type ILedPose = Pick<IPosedTarget, "second" | "knot" | "laid">;
