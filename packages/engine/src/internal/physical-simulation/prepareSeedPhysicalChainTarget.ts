import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieSeedPhysicalChainTarget,
} from "@automovie/interface";

import { preparePhysicalJointPoint } from "../physical-shape-reads/preparePhysicalJointPoint";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import type { ISeedPhysicalChainTargetCarrier } from "./ISeedPhysicalChainTargetCarrier";
import type { ISeedPhysicalChainTargetCarrierAxis } from "./ISeedPhysicalChainTargetCarrierAxis";
import { seedPhysicalChainTarget } from "./seedPhysicalChainTarget";

/**
 * Prepare the seeding of a chain's straight singularity with the shared triangle
 * solver, through bounded coordinates only.
 * @param fixed The profile, the chain and its tolerance.
 * @returns The seeding of the targets a fit begins from, in place, toward its
 * goal.
 */
export function prepareSeedPhysicalChainTarget(
  fixed: Pick<
    IAutoMovieSeedPhysicalChainTarget.IInput,
    "profile" | "chain" | "localPoint" | "tolerance"
  >,
): (
  moment: Omit<
    IAutoMovieSeedPhysicalChainTarget.IInput,
    "profile" | "chain" | "localPoint" | "tolerance"
  >,
) => void {
  // The joint that carries each bone of the chain, in chain order.
  const carriers: (ISeedPhysicalChainTargetCarrier | undefined)[] = fixed.chain.map(
    (bone: string): ISeedPhysicalChainTargetCarrier | undefined => {
      const joint: IAutoMoviePhysicalJoint | undefined =
        fixed.profile.joints.find(
          (candidate: IAutoMoviePhysicalJoint): boolean =>
            candidate.child === bone,
        );
      if (joint === undefined) return undefined;
      return {
        joint,
        axes: joint.axes.map((axis): ISeedPhysicalChainTargetCarrierAxis => ({
          direction: {
            x: axis.axis === "x" ? 1 : 0,
            y: axis.axis === "y" ? 1 : 0,
            z: axis.axis === "z" ? 1 : 0,
          },
          width: axis.maximum - axis.minimum,
          sign: axis.maximum >= -axis.minimum ? -1 : 1,
        })),
      };
    },
  );
  const anchors = fixed.chain.map((bone) =>
    preparePhysicalJointPoint(fixed.profile, bone),
  );
  const endpoint = preparePhysicalSupportPoint(fixed.localPoint);
  return (
    moment: Omit<
      IAutoMovieSeedPhysicalChainTarget.IInput,
      "profile" | "chain" | "localPoint" | "tolerance"
    >,
  ): void => seedPhysicalChainTarget(
    { ...fixed, ...moment },
    carriers,
    anchors,
    endpoint,
  );
}
