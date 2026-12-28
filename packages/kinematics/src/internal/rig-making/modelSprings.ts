import type {
  IAutoMovieMotionBranch,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigLooseJoints,
} from "@automovie/interface";
import { AutoMoviePhysicsBeamMechanics } from "@automovie/physics";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { errorsOf } from "./errorsOf";

/**
 * Give each hinge that turns an elastic beam the spring and the damping of that beam.
 *
 * Delegates tapered-beam elasticity, carried subtree inertia, and critical viscous damping
 * to `@automovie/physics`, propagating every finding beside the updated joints.
 */
export function modelSprings(
  source: Pick<IModelSource, "affordances">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): ISprings {
  const beams: ReadonlyMap<string, IAutoMovieMotionBranch> = new Map(
    source.affordances.flatMap(
      ({ id, beam }): readonly (readonly [string, IAutoMovieMotionBranch])[] =>
        beam === undefined ? [] : [[id, beam]],
    ),
  );
  const sprung: string[] = [];
  const joints: readonly IAutoMovieRigJoint[] = tree.joints.map(
    (joint): IAutoMovieRigJoint => {
      const beam: IAutoMovieMotionBranch | undefined = beams.get(joint.id);
      const axis: IAutoMovieRigAxis | undefined = joint.motion.type === "axes"
        ? joint.motion.axes[0]
        : undefined;
      if (beam === undefined || axis === undefined) return joint;
      const solved = AutoMoviePhysicsBeamMechanics.beamHinge({
        length: beam.length,
        radius: beam.radius,
        tip: beam.tip,
        stiffness: beam.stiffness,
        damping: beam.damping,
        link: joint.child,
        axis: axis.direction,
        joints: tree.joints,
        links,
      });
      for (const finding of [...errorsOf(solved), ...(solved.warnings ?? [])])
        report.push(
          finding.value === null ? { ...finding, value: joint.id } : finding,
        );
      sprung.push(joint.id);
      const { stiffness, damping, friction } = solved.value;
      return {
        ...joint,
        motion: {
          type: "axes",
          axes: [
            {
              ...axis,
              stiffness,
              ...(damping === null ? {} : { damping }),
              friction,
            },
          ],
        },
      };
    },
  );
  return {
    joints,
    loose: sprung.length === 0
      ? []
      : [{ type: "joints", id: `${tree.root}#springs`, joints: sprung }],
  };
}

/** The joints of a model with the springs of those that stand for a bent beam. */
interface ISprings {
  readonly joints: readonly IAutoMovieRigJoint[];
  readonly loose: readonly IAutoMovieRigLooseJoints[];
}
