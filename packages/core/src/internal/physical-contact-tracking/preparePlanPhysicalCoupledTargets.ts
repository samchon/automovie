import { prepareInitialPhysicalContactTargets } from "../physical-contact-targets/prepareInitialPhysicalContactTargets";
import type { preparePhysicalContactBindingAdmission } from "../physical-contact-targets/preparePhysicalContactBindingAdmission";
import { preparePhysicalContactTargetBones } from "../physical-contact-targets/preparePhysicalContactTargetBones";
import { preparePhysicalContactTargetRows } from "../physical-contact-targets/preparePhysicalContactTargetRows";
import type { IPlanPhysicalCoupledTargetsInput } from "./IPlanPhysicalCoupledTargetsInput";
import type { IPlanPhysicalCoupledTargetsPreparedBody } from "./IPlanPhysicalCoupledTargetsPreparedBody";
import type { IPlanPhysicalCoupledTargetsResult } from "./IPlanPhysicalCoupledTargetsResult";
import { planPhysicalCoupledTargets } from "./planPhysicalCoupledTargets";

/**
 * Prepare the fits of a scene's mutually adjustable groups.
 * @returns The fit of one group against one candidate scene. Participating
 * roots and outside receivers borrow the simultaneous placement. All admitted
 * geometric rows share one bounded solve. Only convergence supplies goals.
 */
export function preparePlanPhysicalCoupledTargets(
  fixed: Pick<IPlanPhysicalCoupledTargetsInput, "scene" | "geometry" | "floor">,
  participating: readonly string[],
  admission: ReturnType<typeof preparePhysicalContactBindingAdmission>,
): (
  moment: Pick<IPlanPhysicalCoupledTargetsInput, "members" | "actual">,
) => IPlanPhysicalCoupledTargetsResult {
  const { repeated, profiles } = admission;
  const bodies: IPlanPhysicalCoupledTargetsPreparedBody[] = repeated
    ? []
    : fixed.scene.bodies
        .filter((body) => participating.includes(body.id))
        .map((body) => ({
          body,
          admit: admission.forBody(body),
          seed: prepareInitialPhysicalContactTargets(body.profile, body.id),
          bonesOf: preparePhysicalContactTargetBones(
            body.profile,
            body.selfAvoidance,
          ),
          rowsOf: preparePhysicalContactTargetRows({
            body: body.id,
            profiles,
            selfAvoidance: body.selfAvoidance,
            geometry: fixed.geometry,
            floor: fixed.floor,
          }),
        }));
  return (
    moment: Pick<IPlanPhysicalCoupledTargetsInput, "members" | "actual">,
  ): IPlanPhysicalCoupledTargetsResult =>
    planPhysicalCoupledTargets(
      { ...fixed, ...moment },
      repeated,
      profiles,
      bodies,
    );
}
