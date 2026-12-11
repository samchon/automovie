import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { createHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/**
 * Report the available soft props for one that declares none.
 */
function refuseRigid(
  state: IHumanPerformanceState,
  subject: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "prop",
    value: subject,
    feasible: {
      kind: "alternatives",
      values: state.props
        .filter(({ prop }): boolean => prop.soft !== undefined)
        .map(({ prop }): string => prop.subject),
    },
    reason: `the prop ${subject} has no soft domain`,
    fix: "read a prop that declares `soft`",
  });
}

export { refuseRigid as refuseRigidHumanPerformanceProp };
