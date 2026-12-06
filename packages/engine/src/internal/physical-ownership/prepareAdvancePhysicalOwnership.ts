import type {
  IAutoMoviePhysicalHandoff,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import { hasPhysicalHandoff } from "../physical-simulation/hasPhysicalHandoff";
import type {
  IAdvancePhysicalOwnershipJoint,
} from "./IAdvancePhysicalOwnershipJoint";
import { relative } from "./relative";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";
import { rotationVectorDerivative } from "../physical-rotation-vector/rotationVectorDerivative";
import { rotationVectorExp } from "../physical-rotation-vector/rotationVectorExp";
import { rotationVectorLog } from "../physical-rotation-vector/rotationVectorLog";
import { rotationVectorVelocity } from "../physical-rotation-vector/rotationVectorVelocity";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function prepareAdvancePhysicalOwnership(
  fixed: Pick<
    AutoMovieEnginePhysics.IAdvancePhysicalOwnershipInput,
    "body" | "bound" | "nativeRate"
  >,
): (
  input: Omit<
    AutoMovieEnginePhysics.IAdvancePhysicalOwnershipInput,
    "body" | "bound" | "nativeRate"
  >,
) => AutoMovieEnginePhysics.IAdvancePhysicalOwnershipResult {
  const { body, bound, nativeRate } = fixed;
  const dt: number = 1 / nativeRate;
  const kinematic: boolean = body.mode.kind === "kinematic";
  const every: readonly string[] = body.profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): string => segment.bone,
  );
  const at: number = bound.ids.indexOf(body.id);
  const segments: readonly AutoMovieEngineXpbdBody[] = bound.segments[at]!;
  const ordered: readonly number[] = bound.order[at]!;
  const bones: readonly string[] = bound.bones[at]!;
  const links: readonly IAutoMovieEnginePhysicalBinding.ILink[] =
    bound.links[at]!;
  const carriers: readonly number[] = bound.carriers[at]!;
  const returnDuration: number = body.handoffDuration ?? 0.2;
  const joints: readonly (IAdvancePhysicalOwnershipJoint | undefined)[] =
    segments.map((_, segment): IAdvancePhysicalOwnershipJoint | undefined => {
      const joint: IAutoMoviePhysicalJoint | undefined =
        body.profile.joints[carriers[segment]!];
      if (joint === undefined) return undefined;
      const parent: number = links[carriers[segment]!]!.parent;
      return { joint, parent };
    });
  return (
    input: Omit<
      AutoMovieEnginePhysics.IAdvancePhysicalOwnershipInput,
      "body" | "bound" | "nativeRate"
    >,
  ): AutoMovieEnginePhysics.IAdvancePhysicalOwnershipResult => {
    const t: number = input.tick / nativeRate;
    const previousTime: number = (input.tick - 1) / nativeRate;
    const membership: ReadonlySet<string> = new Set(
      kinematic ? [] : (input.target.dynamicSegments ?? every),
    );
    const selected: string[] = [...membership];
    const chosen: readonly boolean[] = bones.map((bone): boolean =>
      membership.has(bone),
    );
    const goals: Record<string, IAutoMovieSamplePhysicalTarget.IResult> = {
      ...input.goals,
    };
    const transitions: (IAutoMoviePhysicalHandoff | undefined)[] = [
      ...(bound.handoffs[at] ?? segments.map((): undefined => undefined)),
    ];
    const ownership: typeof bound.ownership = [];
    const previous: string[] = bound.dynamic[at]!;
    if (
    selected.length === previous.length &&
    previous.every((bone: string): boolean => membership.has(bone)) &&
    !hasPhysicalHandoff(transitions)
  ) {
      for (const segment of ordered) if (!chosen[segment]) author(segment);
      return { selected, goals, transitions, ownership };
    }
  // Every segment's solved state as this pass found it, by segment.
    const actual: IAutoMovieSamplePhysicalTarget.IResult[] = segments.map(
    (rigid: AutoMovieEngineXpbdBody): IAutoMovieSamplePhysicalTarget.IResult => {
      const position = rigid.translation();
      return {
        pose: { position, rotation: rigid.rotation() },
        velocity: rigid.velocityAtPoint(position),
        angularVelocity: rigid.angvel(),
      };
    },
  );
    const authored: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
    input.goals;
  /*
   * Extend the current fitted reference back one native tick using its
   * tangent. A new interval or fit can replace the preceding reference.
   */
    function before(bone: string): IAutoMovieSamplePhysicalTarget.IResult {
      const goal: IAutoMovieSamplePhysicalTarget.IResult = authored[bone]!;
      return {
        ...goal,
        pose: {
          position: subtract(
            goal.pose.position,
            scale(goal.velocity, dt),
          ),
          rotation: multiply(
            rotationVectorExp(
              scale(goal.angularVelocity, -dt),
            ),
            goal.pose.rotation,
          ),
        },
      };
    }
    for (const segment of ordered) {
      const bone: string = bones[segment]!;
      const rigid: AutoMovieEngineXpbdBody = segments[segment]!;
      if (chosen[segment]) {
        transitions[segment] = undefined;
        if (!rigid.isDynamic()) {
          const velocity: IAutoMovieVector3 = rigid.linvel();
          const angular: IAutoMovieVector3 = rigid.angvel();
          rigid.setDynamic(true);
          rigid.setLinvel(velocity);
          rigid.setAngvel(angular);
          ownership.push({
            body: body.id,
            bone,
            time: previousTime,
            kind: "dynamic",
          });
        }
        continue;
      }
      const carrier: IAdvancePhysicalOwnershipJoint | undefined =
      joints[segment];
      const joint: IAutoMoviePhysicalJoint | undefined = carrier?.joint;
      const parent: string | undefined = joint?.parent;
      if (rigid.isDynamic()) {
        const solved: IAutoMovieSamplePhysicalTarget.IResult = relative(
          actual[segment]!,
          parent ? actual[carrier!.parent]! : undefined,
        );

        const intended: IAutoMovieSamplePhysicalTarget.IResult = relative(
          before(bone),
          parent ? before(parent) : undefined,
        );
        const difference: IAutoMovieRigidTransform["rotation"] =
        multiply(
          solved.pose.rotation,
          inverse(intended.pose.rotation),
        );
        const rotation: IAutoMovieVector3 =
        rotationVectorLog(difference);
        const position: IAutoMovieVector3 = joint
          ? subtract(
              solved.pose.position,
              subtract(
                joint.parentFrame.position,
                rotateVector(
                  solved.pose.rotation,
                  joint.childFrame.position,
                ),
              ),
            )
          : subtract(
              solved.pose.position,
              intended.pose.position,
            );
        const velocity: IAutoMovieVector3 = joint
          ? add(
              solved.velocity,
              cross(
                solved.angularVelocity,
                rotateVector(
                  solved.pose.rotation,
                  joint.childFrame.position,
                ),
              ),
            )
          : subtract(
              solved.velocity,
              intended.velocity,
            );
        transitions[segment] = {
        tick: input.tick - 1,
        duration: returnDuration,
        position,
        velocity,
        rotation,
        angularVelocity: rotationVectorDerivative(
          rotation,
          subtract(
            solved.angularVelocity,
            rotateVector(
              difference,
              intended.angularVelocity,
            ),
          ),
        ),
      };
        rigid.setDynamic(false);
        ownership.push({
          body: body.id,
          bone,
          time: previousTime,
          kind: "return",
        });
      }
      if (transitions[segment]?.completed) transitions[segment] = undefined;
      const transition: IAutoMoviePhysicalHandoff | undefined =
      transitions[segment];
      if (transition) {
        const ratio: number = Math.min(
        1,
        Math.max(
          0,
          (input.tick - transition.tick) /
            (transition.duration * nativeRate),
        ),
      );
        const position: number = 2 * ratio ** 3 - 3 * ratio ** 2 + 1;
        const velocity: number =
        (ratio ** 3 - 2 * ratio ** 2 + ratio) * transition.duration;
        const goal: IAutoMovieSamplePhysicalTarget.IResult = relative(
          authored[bone]!,
          parent ? authored[parent]! : undefined,
        );
        const parentPose: IAutoMovieRigidTransform | undefined = parent
          ? goals[parent]!.pose
          : undefined;
        const vector: IAutoMovieVector3 = add(
          scale(transition.rotation, position),
          scale(transition.angularVelocity, velocity),
        );
        const offset: IAutoMovieRigidTransform["rotation"] =
        rotationVectorExp(vector);
        const rotation: IAutoMovieRigidTransform["rotation"] =
        multiply(offset, goal.pose.rotation);
        const first: number =
        (6 * ratio ** 2 - 6 * ratio) / transition.duration;
        const second: number = 3 * ratio ** 2 - 4 * ratio + 1;
        const localAngular: IAutoMovieVector3 = add(
        rotationVectorVelocity(
          vector,
          add(
            scale(transition.rotation, first),
            scale(transition.angularVelocity, second),
          ),
        ),
        rotateVector(offset, goal.angularVelocity),
      );
        const local: IAutoMovieVector3 = add(
          joint
            ? subtract(
                joint.parentFrame.position,
                rotateVector(
                  rotation,
                  joint.childFrame.position,
                ),
              )
            : goal.pose.position,
          add(
            scale(transition.position, position),
            scale(transition.velocity, velocity),
          ),
        );
        const localVelocity: IAutoMovieVector3 = add(
          joint
            ? scale(
                cross(
                  localAngular,
                  rotateVector(
                    rotation,
                    joint.childFrame.position,
                  ),
                ),
                -1,
              )
            : goal.velocity,
          add(
            scale(transition.position, first),
            scale(transition.velocity, second),
          ),
        );
        const pose: IAutoMovieRigidTransform = parentPose
          ? {
              position: add(
                parentPose.position,
                rotateVector(
                  parentPose.rotation,
                  local,
                ),
              ),
              rotation: multiply(
                parentPose.rotation,
                rotation,
              ),
            }
          : { position: local, rotation };
        const worldVelocity: IAutoMovieVector3 = parent
          ? add(
              goals[parent]!.velocity,
              add(
                cross(
                  goals[parent]!.angularVelocity,
                  rotateVector(
                    parentPose!.rotation,
                    local,
                  ),
                ),
                rotateVector(
                  parentPose!.rotation,
                  localVelocity,
                ),
              ),
            )
          : localVelocity;
        goals[bone] = {
        ...goals[bone]!,
        pose,
        velocity: worldVelocity,
        angularVelocity: parent
          ? add(
              goals[parent]!.angularVelocity,
              rotateVector(
                parentPose!.rotation,
                localAngular,
              ),
            )
          : localAngular,
      };
        if (ratio === 1) {
          transitions[segment] = { ...transition, completed: true };
          ownership.push({
            body: body.id,
            bone,
            time: t,
            kind: "authored",
          });
        }
      } else {
        author(segment);
        continue;
      }
      write(segment);
    }
    return { selected, goals, transitions, ownership };

    function author(segment: number): void {
      const bone: string = bones[segment]!;
      const goal: IAutoMovieSamplePhysicalTarget.IResult = goals[bone]!;
      const joint: IAutoMoviePhysicalJoint | undefined =
      joints[segment]?.joint;
      if (joint) {
        const parent: IAutoMovieSamplePhysicalTarget.IResult =
        goals[joint.parent]!;
        const proximal: IAutoMovieVector3 =
        rotateVector(
          parent.pose.rotation,
          joint.parentFrame.position,
        );
        const distal: IAutoMovieVector3 =
        rotateVector(
          goal.pose.rotation,
          joint.childFrame.position,
        );
        goals[bone] = {
        ...goal,
        pose: {
          ...goal.pose,
          position: subtract(
            add(parent.pose.position, proximal),
            distal,
          ),
        },
        velocity: subtract(
          add(
            parent.velocity,
            cross(parent.angularVelocity, proximal),
          ),
          cross(goal.angularVelocity, distal),
        ),
      };
      }
      write(segment);
    }

    function write(segment: number): void {
      const goal: IAutoMovieSamplePhysicalTarget.IResult =
      goals[bones[segment]!]!;
      const rigid: AutoMovieEngineXpbdBody = segments[segment]!;
      rigid.setNextKinematicTranslation(goal.pose.position);
      rigid.setNextKinematicRotation(goal.pose.rotation);
    }
  };
}
