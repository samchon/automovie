import type {
  IAutoMovieEntry,
  IAutoMoviePhysicalHandoff,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  AutoMovieEnginePhysicalRotationVector,
} from "../AutoMovieEnginePhysicalRotationVector";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { hasPhysicalHandoff } from "./hasPhysicalHandoff";
import { stabilizePhysicalJointReturn } from "./stabilizePhysicalJointReturn";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Switch native ownership at declared subtree boundaries. Activation retains
 * the actual transform and explicitly carries the native kinematic COM and
 * angular velocities. Return uses cubic Hermite corrections in parent-local
 * transforms; SO(3)'s left Jacobian preserves the initial angular derivative. A
 * return starts from the solved joint rotation post-stabilized onto the joint's
 * limit box (Cline and Pai 2003), removing the drift finite solver iterations
 * leave, and records that projection's angle on its event. Both colliders and
 * cache readers follow these same native placements. This never blends a
 * rendered skeleton over a different physical body.
 */
export function advancePhysicalOwnershipPhysics(
  input: IAdvancePhysicalOwnershipInput,
): string[] {
  const seconds: number = input.tick / input.nativeRate;
  const previousSeconds: number = (input.tick - 1) / input.nativeRate;
  const dt: number = 1 / input.nativeRate;
  const kinematic: boolean = input.body.mode.kind === "kinematic";
  const selected: string[] = (
    kinematic
      ? []
      : (input.target.dynamicSegments ??
        input.body.profile.segments.map(
          (segment: IAutoMoviePhysicalSegment): string => segment.bone,
        ))
  ).filter((bone, index, list) => list.indexOf(bone) === index);
  const owned: string[] = [];
  const at: number = input.bound.ids.indexOf(input.body.id);
  const segments: readonly IAutoMovieEntry<string, AutoMovieEngineXpbdBody>[] =
    input.bound.segments[at]!;
  const jointByChild: readonly IAutoMovieEntry<
    string,
    IAutoMoviePhysicalJoint
  >[] = input.bound.jointByChild[at]!;
  const transitions: Record<string, IAutoMoviePhysicalHandoff> =
    input.bound.handoffs[at] ?? Object.create(null);
  input.bound.handoffs[at] = transitions;
  const previous: string[] = input.bound.dynamic[at]!;
  const ordered: readonly IAutoMoviePhysicalSegment[] = input.bound.order[at]!;
  input.bound.dynamic[at] = selected;
  if (
    (selected === previous ||
      (selected.length === previous.length &&
        selected.every((bone: string): boolean => previous.includes(bone)))) &&
    !hasPhysicalHandoff(transitions)
  ) {
    for (const segment of ordered)
      if (!selected.includes(segment.bone)) author(segment);
    return selected;
  }
  const actual: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
    Object.fromEntries(
      segments.map(
        ({
          key: bone,
          value: rigid,
        }: IAutoMovieEntry<string, AutoMovieEngineXpbdBody>): [
          string,
          IAutoMovieSamplePhysicalTarget.IResult,
        ] => [
          bone,
          {
            pose: { position: rigid.translation(), rotation: rigid.rotation() },
            velocity: rigid.velocityAtPoint(rigid.translation()),
            angularVelocity: rigid.angvel(),
          },
        ],
      ),
    );
  const authored: Record<string, IAutoMovieSamplePhysicalTarget.IResult> = {
    ...input.goals,
  };
  const entering: string[] = [];
  for (const segment of ordered)
    if (
      !selected.includes(segment.bone) &&
      segments.find((entry) => entry.key === segment.bone)!.value.isDynamic()
    ) {
      if (!entering.includes(segment.bone)) entering.push(segment.bone);
      const parent: string | undefined = jointByChild.find(
        (entry) => entry.key === segment.bone,
      )?.value.parent;
      if (parent !== undefined && !entering.includes(parent))
        entering.push(parent);
    }
  const before: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
    Object.fromEntries(
      entering.map(
        (bone: string): [string, IAutoMovieSamplePhysicalTarget.IResult] => {
          const goal: IAutoMovieSamplePhysicalTarget.IResult = authored[bone]!;
          return [
            bone,
            {
              ...goal,
              pose: {
                position: AutoMovieEngineVector3.subtract(
                  goal.pose.position,
                  AutoMovieEngineVector3.scale(goal.velocity, dt),
                ),
                rotation: AutoMovieEngineQuaternion.multiply(
                  AutoMovieEnginePhysicalRotationVector.exp(
                    AutoMovieEngineVector3.scale(goal.angularVelocity, -dt),
                  ),
                  goal.pose.rotation,
                ),
              },
            },
          ];
        },
      ),
    );
  for (const segment of ordered) {
    const bone: string = segment.bone;
    const rigid: AutoMovieEngineXpbdBody = segments.find(
      (entry) => entry.key === bone,
    )!.value;
    if (selected.includes(bone)) {
      delete transitions[bone];
      if (!rigid.isDynamic()) {
        const velocity: IAutoMovieVector3 = rigid.linvel();
        const angular: IAutoMovieVector3 = rigid.angvel();
        rigid.setDynamic(true);
        rigid.setLinvel(velocity);
        rigid.setAngvel(angular);
        input.bound.ownership.push({
          body: input.body.id,
          bone,
          seconds: previousSeconds,
          kind: "dynamic",
        });
      }
      continue;
    }
    const joint: IAutoMoviePhysicalJoint | undefined = jointByChild.find(
      (entry) => entry.key === bone,
    )?.value;
    const parent: string | undefined = joint?.parent;
    writable(bone);
    if (rigid.isDynamic()) {
      const drifted: IAutoMovieSamplePhysicalTarget.IResult = relative(
        actual[bone]!,
        parent ? actual[parent]! : undefined,
      );

      // The return starts from the solved state post-stabilized onto the
      // joint's limits, and the projection's angle is recorded on its event.
      const stabilized: stabilizePhysicalJointReturn.IResult =
        stabilizePhysicalJointReturn(drifted, joint);
      const solved: IAutoMovieSamplePhysicalTarget.IResult = stabilized.result;
      const intended: IAutoMovieSamplePhysicalTarget.IResult = relative(
        before[bone]!,
        parent ? before[parent]! : undefined,
      );
      const difference: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          solved.pose.rotation,
          AutoMovieEngineQuaternion.inverse(intended.pose.rotation),
        );
      const rotation: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(difference);
      const position: IAutoMovieVector3 = joint
        ? AutoMovieEngineVector3.subtract(
            solved.pose.position,
            AutoMovieEngineVector3.subtract(
              joint.parentFrame.position,
              AutoMovieEngineQuaternion.rotateVector(
                solved.pose.rotation,
                joint.childFrame.position,
              ),
            ),
          )
        : AutoMovieEngineVector3.subtract(
            solved.pose.position,
            intended.pose.position,
          );
      const velocity: IAutoMovieVector3 = joint
        ? AutoMovieEngineVector3.add(
            solved.velocity,
            AutoMovieEngineVector3.cross(
              solved.angularVelocity,
              AutoMovieEngineQuaternion.rotateVector(
                solved.pose.rotation,
                joint.childFrame.position,
              ),
            ),
          )
        : AutoMovieEngineVector3.subtract(solved.velocity, intended.velocity);
      transitions[bone] = {
        tick: input.tick - 1,
        duration: input.body.handoffSeconds ?? 0.2,
        position,
        velocity,
        rotation,
        angularVelocity: AutoMovieEnginePhysicalRotationVector.derivative(
          rotation,
          AutoMovieEngineVector3.subtract(
            solved.angularVelocity,
            AutoMovieEngineQuaternion.rotateVector(
              difference,
              intended.angularVelocity,
            ),
          ),
        ),
      };
      rigid.setDynamic(false);
      input.bound.ownership.push({
        body: input.body.id,
        bone,
        seconds: previousSeconds,
        kind: "return",
        ...(joint === undefined ? {} : { stabilization: stabilized.angle }),
      });
    }
    if (transitions[bone]?.completed) delete transitions[bone];
    const transition: IAutoMoviePhysicalHandoff | undefined = transitions[bone];
    if (transition) {
      const fraction: number = Math.min(
        1,
        Math.max(
          0,
          (input.tick - transition.tick) /
            (transition.duration * input.nativeRate),
        ),
      );
      const position: number = 2 * fraction ** 3 - 3 * fraction ** 2 + 1;
      const velocity: number =
        (fraction ** 3 - 2 * fraction ** 2 + fraction) * transition.duration;
      const goal: IAutoMovieSamplePhysicalTarget.IResult = relative(
        authored[bone]!,
        parent ? authored[parent]! : undefined,
      );
      const parentPose: IAutoMovieRigidTransform | undefined = parent
        ? input.goals[parent]!.pose
        : undefined;
      const vector: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(transition.rotation, position),
        AutoMovieEngineVector3.scale(transition.angularVelocity, velocity),
      );
      const offset: IAutoMovieRigidTransform["rotation"] = AutoMovieEnginePhysicalRotationVector.exp(vector);
      // The Hermite blend runs in rotation-vector space and carries the
      // entry's angular velocity, so between two in-box ends it may leave
      // the joint's limit box; the return is projected back onto the box,
      // the same projection that post-stabilizes its entry (Cline and Pai
      // 2003), since the joint's limits bind the body the whole time.
      const blended: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(offset, goal.pose.rotation);
      const rotation: IAutoMovieRigidTransform["rotation"] =
        joint === undefined
          ? blended
          : AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(
                joint.parentFrame.rotation,
                AutoMovieEnginePhysics.projectPhysicalJointRotation(
                  joint,
                  AutoMovieEngineQuaternion.multiply(
                    AutoMovieEngineQuaternion.multiply(
                      AutoMovieEngineQuaternion.inverse(
                        joint.parentFrame.rotation,
                      ),
                      blended,
                    ),
                    joint.childFrame.rotation,
                  ),
                ),
              ),
              AutoMovieEngineQuaternion.inverse(joint.childFrame.rotation),
            );
      const first: number =
        (6 * fraction ** 2 - 6 * fraction) / transition.duration;
      const second: number = 3 * fraction ** 2 - 4 * fraction + 1;
      const localAngular: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEnginePhysicalRotationVector.velocity(
          vector,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(transition.rotation, first),
            AutoMovieEngineVector3.scale(transition.angularVelocity, second),
          ),
        ),
        AutoMovieEngineQuaternion.rotateVector(offset, goal.angularVelocity),
      );
      const local: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        joint
          ? AutoMovieEngineVector3.subtract(
              joint.parentFrame.position,
              AutoMovieEngineQuaternion.rotateVector(
                rotation,
                joint.childFrame.position,
              ),
            )
          : goal.pose.position,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(transition.position, position),
          AutoMovieEngineVector3.scale(transition.velocity, velocity),
        ),
      );
      const localVelocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        joint
          ? AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.cross(
                localAngular,
                AutoMovieEngineQuaternion.rotateVector(
                  rotation,
                  joint.childFrame.position,
                ),
              ),
              -1,
            )
          : goal.velocity,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(transition.position, first),
          AutoMovieEngineVector3.scale(transition.velocity, second),
        ),
      );
      input.goals[bone]!.pose = parentPose
        ? {
            position: AutoMovieEngineVector3.add(
              parentPose.position,
              AutoMovieEngineQuaternion.rotateVector(
                parentPose.rotation,
                local,
              ),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              parentPose.rotation,
              rotation,
            ),
          }
        : { position: local, rotation };
      input.goals[bone]!.velocity = parent
        ? AutoMovieEngineVector3.add(
            input.goals[parent]!.velocity,
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.cross(
                input.goals[parent]!.angularVelocity,
                AutoMovieEngineQuaternion.rotateVector(
                  parentPose!.rotation,
                  local,
                ),
              ),
              AutoMovieEngineQuaternion.rotateVector(
                parentPose!.rotation,
                localVelocity,
              ),
            ),
          )
        : localVelocity;
      input.goals[bone]!.angularVelocity = parent
        ? AutoMovieEngineVector3.add(
            input.goals[parent]!.angularVelocity,
            AutoMovieEngineQuaternion.rotateVector(
              parentPose!.rotation,
              localAngular,
            ),
          )
        : localAngular;
      if (fraction === 1) {
        transition.completed = true;
        input.bound.ownership.push({
          body: input.body.id,
          bone,
          seconds,
          kind: "authored",
        });
      }
    } else {
      author(segment);
      continue;
    }
    write(segment);
  }
  return selected;

  /*
   * Bone origins follow the same fixed pivots as colliders, including angular
   * transport velocity.
   */
  function author(segment: IAutoMoviePhysicalSegment): void {
    const bone: string = segment.bone;
    const goal: IAutoMovieSamplePhysicalTarget.IResult = writable(bone);
    const joint: IAutoMoviePhysicalJoint | undefined = jointByChild.find(
      (entry) => entry.key === bone,
    )?.value;
    if (joint) {
      const parent: IAutoMovieSamplePhysicalTarget.IResult =
        input.goals[joint.parent]!;
      const proximal: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(
          parent.pose.rotation,
          joint.parentFrame.position,
        );
      const distal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        goal.pose.rotation,
        joint.childFrame.position,
      );
      goal.pose.position = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(parent.pose.position, proximal),
        distal,
      );
      goal.velocity = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          parent.velocity,
          AutoMovieEngineVector3.cross(parent.angularVelocity, proximal),
        ),
        AutoMovieEngineVector3.cross(goal.angularVelocity, distal),
      );
    }
    write(segment);
  }

  /*
   * Detach only coordinates this ownership pass actually changes.
   */
  function writable(bone: string): IAutoMovieSamplePhysicalTarget.IResult {
    if (!owned.includes(bone)) {
      input.goals[bone] = AutoMovieEnginePhysics.copyPhysicalTarget(input.goals[bone]!);
      owned.push(bone);
    }
    return input.goals[bone]!;
  }

  /*
   * Hand the same actual collider/display trajectory to the solver.
   */
  function write(segment: IAutoMoviePhysicalSegment): void {
    const bone: string = segment.bone;
    const goal: IAutoMovieSamplePhysicalTarget.IResult = input.goals[bone]!;
    const rigid: AutoMovieEngineXpbdBody = segments.find(
      (entry) => entry.key === bone,
    )!.value;
    rigid.setNextKinematicTranslation(goal.pose.position);
    rigid.setNextKinematicRotation(goal.pose.rotation);
  }
}

/*
 * Parent-relative spatial derivatives include transport by the parent's actual
 * angular velocity.
 */
function relative(
  child: IAutoMovieSamplePhysicalTarget.IResult,
  parent?: IAutoMovieSamplePhysicalTarget.IResult,
): IAutoMovieSamplePhysicalTarget.IResult {
  if (!parent) return child;
  const inverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(parent.pose.rotation);
  const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    child.pose.position,
    parent.pose.position,
  );
  return {
    pose: {
      position: AutoMovieEngineQuaternion.rotateVector(inverse, displacement),
      rotation: AutoMovieEngineQuaternion.multiply(
        inverse,
        child.pose.rotation,
      ),
    },
    velocity: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(child.velocity, parent.velocity),
        AutoMovieEngineVector3.cross(parent.angularVelocity, displacement),
      ),
    ),
    angularVelocity: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        child.angularVelocity,
        parent.angularVelocity,
      ),
    ),
  };
}

interface IAdvancePhysicalOwnershipInput {
  /*
   * Admitted provider and ownership duration.
   */ body: IAutoMoviePhysicalSimulationInput.IBody;
  /*
   * Current causal ownership selection.
   */ target: IAutoMoviePhysicalSimulationInput.ITarget;
  /*
   * Native handles and serialized transition state.
   */ bound: IAutoMovieEnginePhysicalBinding;
  /*
   * Authored or contact-fitted world goals, updated for returning subtrees.
   */ goals: Record<string, IAutoMovieSamplePhysicalTarget.IResult>;
  /*
   * Exact next solver tick; floating-point timesteps never establish event
   * time.
   */ tick: number;
  /*
   * Declared integer native ticks per second.
   */ nativeRate: number;
}
