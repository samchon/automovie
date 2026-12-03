import type {
  IAutoMovieFitPhysicalWholeBodyTarget,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieSolvePhysicalArticulationTargets,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Fit a whole articulated body to one endpoint goal while a support segment
 * stays held, turning only about its contact.
 *
 * The tree is held from the support (rerootPhysicalProfile), and a
 * virtual base hinges onto it at the contact point about the contact normal
 * within the declared turn, so the old root (a pelvis) rotates, tilts and
 * translates through the support chain's own joints while the reaching chain
 * reaches. Every coordinate stays inside its own declared ROM, the contact
 * point never moves, and the bounded articulation solver
 * (solvePhysicalArticulationTargets) accepts only residual decreases.
 * The residual is the goal point's world error in metres and, when an approach
 * is declared, the weighted difference between the endpoint's local direction
 * carried to world and the approach direction.
 * Returns: World poses of every original segment, and the residual report, at a
 * moment's goal, targets and support contact.
 */
export function prepareFitPhysicalWholeBodyTarget(
  input: prepareFitPhysicalWholeBodyTarget.IFitPhysicalWholeBodyTargetFixed,
): (
  moment: prepareFitPhysicalWholeBodyTarget.IFitPhysicalWholeBodyTargetMoment,
) => IAutoMovieFitPhysicalWholeBodyTarget.IResult {
  const pivot: string = `${input.support.bone}:pivot`;
  if (
    input.profile.segments.some(
      (s: IAutoMoviePhysicalSegment): boolean => s.bone === pivot,
    )
  )
    throw new Error(`Physical pivot name ${pivot} is taken`);
  const rerooted: IAutoMoviePhysicalProfile = AutoMovieEnginePhysics.rerootPhysicalProfile(
    input.profile,
    input.support.bone,
  );
  const inverted: string[] = rerooted.joints
    .filter(
      (joint: IAutoMoviePhysicalJoint, k: number): boolean =>
        joint !== input.profile.joints[k],
    )
    .map((joint: IAutoMoviePhysicalJoint): string => joint.id);

  // A listed segment moves by its joint toward the old root, which after
  // inversion is the joint whose child is its old parent.
  const listed: string[] = [
    input.support.bone,
    ...input.profile.joints
      .filter((joint: IAutoMoviePhysicalJoint): boolean =>
        input.bones.includes(joint.child),
      )
      .map((joint: IAutoMoviePhysicalJoint): string =>
        inverted.includes(joint.id) ? joint.parent : joint.child,
      ),
  ];
  const moving: string[] = listed.filter(
    (bone, at) => listed.indexOf(bone) === at,
  );
  const axes: IAutoMoviePhysicalJoint["axes"] = [
    {
      axis: "x",
      minimum: input.support.minimum,
      maximum: input.support.maximum,
      stiffness: 0,
      damping: 0,
      maximumTorque: 0,
      channel: `${pivot}.turn`,
    },
  ];
  return ({ targets: authored, goal, support }) => {
    const held: IAutoMovieRigidTransform = authored[input.support.bone]!;
    const frame: IAutoMovieRigidTransform["rotation"] = along(support.normal);
    const inverse: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineQuaternion.inverse(held.rotation);

    // A virtual base hinged onto the support at its contact, about its normal.
    const profile: IAutoMoviePhysicalProfile = {
      ...rerooted,
      segments: [
        ...rerooted.segments,
        {
          bone: pivot,
          neutral: { position: { ...support.point }, rotation: frame },
          mass: 0,
          centerOfMass: { x: 0, y: 0, z: 0 },
          inertia: { x: 0, y: 0, z: 0 },
          inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
          shapes: [],
        },
      ],
      joints: [
        ...rerooted.joints,
        {
          id: pivot,
          parent: pivot,
          child: input.support.bone,
          parentFrame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          childFrame: {
            position: AutoMovieEngineQuaternion.rotateVector(
              inverse,
              AutoMovieEngineVector3.subtract(support.point, held.position),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(inverse, frame),
          },
          axes,
        },
      ],
    };

    function measure(
      poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
    ): number[] {
      const pose: IAutoMovieRigidTransform = poses[goal.bone]!;
      const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          pose.position,
          AutoMovieEngineQuaternion.rotateVector(
            pose.rotation,
            goal.localPoint,
          ),
        ),
        goal.point,
      );
      const approach: typeof goal.approach = goal.approach;
      const turned: IAutoMovieVector3 = approach
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineQuaternion.rotateVector(
                pose.rotation,
                approach.localDirection,
              ),
              approach.direction,
            ),
            approach.weight,
          )
        : { x: 0, y: 0, z: 0 };
      return [error.x, error.y, error.z, turned.x, turned.y, turned.z];
    }
    const solved: IAutoMovieSolvePhysicalArticulationTargets.IResult =
      AutoMovieEnginePhysics.prepareSolvePhysicalArticulationTargets({ profile, bones: moving })(
        {
          targets: {
            ...authored,
            [pivot]: { position: { ...support.point }, rotation: frame },
          },
          measure,
          iterations: input.iterations,
          tolerance: input.tolerance,
        },
      );
    const rows: number[] = measure(solved.targets);
    const { [pivot]: _pivot, ...targets } = solved.targets;
    return {
      targets,
      residual: solved.residual,
      position: Math.hypot(rows[0]!, rows[1]!, rows[2]!),
      approach: Math.hypot(rows[3]!, rows[4]!, rows[5]!),
    };
  };
}

export namespace prepareFitPhysicalWholeBodyTarget {
  /*
   * What a whole-body fit's preparation fixes.
   */
  export interface IFitPhysicalWholeBodyTargetFixed
    extends Pick<
      IAutoMovieFitPhysicalWholeBodyTarget.IInput,
      "profile" | "bones" | "iterations" | "tolerance"
    > {
    support: Pick<
      IAutoMovieFitPhysicalWholeBodyTarget.IInput["support"],
      "bone" | "minimum" | "maximum"
    >;
  }

  /*
   * What a moment of it reads.
   */
  export interface IFitPhysicalWholeBodyTargetMoment
    extends Pick<
      IAutoMovieFitPhysicalWholeBodyTarget.IInput,
      "targets" | "goal"
    > {
    support: Pick<
      IAutoMovieFitPhysicalWholeBodyTarget.IInput["support"],
      "point" | "normal"
    >;
  }
}

/*
 * The rotation taking +x to a unit direction by the shortest arc.
 */
function along(
  direction: IAutoMovieVector3,
): IAutoMovieRigidTransform["rotation"] {
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(direction);
  if (d.x < -1 + 1e-12) return { x: 0, y: 0, z: 1, w: 0 };
  const half: number = Math.sqrt((1 + d.x) / 2);
  const s: number = 1 / (2 * half);
  return { x: 0, y: -d.z * s, z: d.y * s, w: half };
}
