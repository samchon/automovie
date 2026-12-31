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
 * to `@automovie/physics`, and reports each finding at the beam of its joint. A joint whose beam is refused keeps its
 * declared motion and does not swing.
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
  const axes: IAutoMovieRigAxis[] = [];
  const bent: AutoMoviePhysicsBeamMechanics.IHingedBeam[] = [];
  for (const joint of tree.joints) {
    const beam: IAutoMovieMotionBranch | undefined = beams.get(joint.id);
    const axis: IAutoMovieRigAxis | undefined = joint.motion.type === "axes"
      ? joint.motion.axes[0]
      : undefined;
    if (beam === undefined || axis === undefined) continue;
    sprung.push(joint.id);
    axes.push(axis);
    bent.push({
      length: beam.length,
      radius: beam.radius,
      tip: beam.tip,
      stiffness: beam.stiffness,
      damping: beam.damping,
      link: joint.child,
      axis: axis.direction,
    });
  }
  if (sprung.length === 0) return { joints: tree.joints, loose: [] };
  const hinges = AutoMoviePhysicsBeamMechanics.beamHinges({
    joints: tree.joints,
    links,
    beams: bent,
  });
  let next: number = 0;
  const loose: string[] = [];
  const joints: readonly IAutoMovieRigJoint[] = tree.joints.map(
    (joint): IAutoMovieRigJoint => {
      if (joint.id !== sprung[next]) return joint;
      const axis: IAutoMovieRigAxis = axes[next]!;
      const solved = hinges[next++]!;
      for (const finding of [...errorsOf(solved), ...(solved.warnings ?? [])])
        report.push({
          ...finding,
          segments: ["joints", joint.id, "beam", ...finding.segments],
          value: finding.value === null ? joint.id : finding.value,
        });
      const { stiffness, damping, friction } = solved.value;
      // Without a spring nothing would bring it back, so it stays a joint that is led.
      if (stiffness === null) return joint;
      loose.push(joint.id);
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
    loose: loose.length === 0 ? [] : [{ type: "joints", id: `${tree.root}#springs`, joints: loose }],
  };
}

/** The joints of a model with the springs of those that stand for a bent beam. */
interface ISprings {
  readonly joints: readonly IAutoMovieRigJoint[];
  readonly loose: readonly IAutoMovieRigLooseJoints[];
}
