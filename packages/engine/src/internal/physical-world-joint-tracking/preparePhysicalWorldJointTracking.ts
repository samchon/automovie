import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalStanceJointTarget } from "../../physics/AutoMovieEnginePhysicalStanceJointTarget";
import type { AutoMovieEnginePhysicalWorldJointTracking } from "../../physics/AutoMovieEnginePhysicalWorldJointTracking";
import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { IPhysicalWorldJointTrackingLimb } from "./IPhysicalWorldJointTrackingLimb";
import type { IPhysicalWorldJointTrackingRole } from "./IPhysicalWorldJointTrackingRole";
import type { IPhysicalWorldJointTrackingJoint } from "./IPhysicalWorldJointTrackingJoint";
import { add } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { physicalJointEffort } from "../physical-joint-actuation/physicalJointEffort";
import { physicalRecoveryLifted } from "../physical-recovery-steps/physicalRecoveryLifted";
import { prepareConfigurePhysicalJointMotor } from "../physical-joint-actuation/prepareConfigurePhysicalJointMotor";
import { preparePhysicalRecoveryLimbSwing } from "../physical-recovery-steps/preparePhysicalRecoveryLimbSwing";
import { preparePhysicalStanceJointTargetCompute } from "../physical-stance/preparePhysicalStanceJointTargetCompute";
import { ratePhysicalSwingReference } from "../physical-span/ratePhysicalSwingReference";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

/** Prepare a body's world-frame joint tracking of its sampled goals. */
export function preparePhysicalWorldJointTracking(
  fixed: AutoMovieEnginePhysicalWorldJointTracking.IFixed,
): (scope: AutoMovieEnginePhysicalWorldJointTracking.IScope) => IAutoMoviePhysicalSimulationInput.IDiagnostic[] {
  const { world, input, bound, body }: AutoMovieEnginePhysicalWorldJointTracking.IFixed = fixed;
  const { rate: frameRate } = input;
  const at: number = bound.ids.indexOf(body.id);
  const recoveryStrength: number = body.balance?.jointStrength ?? 1;
  const limbs: readonly IPhysicalWorldJointTrackingLimb[] = (
    body.balance?.pattern.limbs ?? []
  ).map((limb): IPhysicalWorldJointTrackingLimb => ({
    bone: limb.bone,
    swing: preparePhysicalRecoveryLimbSwing(limb.bone),
  }));
  const joints: readonly IPhysicalWorldJointTrackingJoint[] = body.profile.joints.map(
    (joint, index): IPhysicalWorldJointTrackingJoint => ({
      joint,
      native: bound.joints[at]![index]!,
      roles: (body.balance?.pattern.limbs ?? []).map((limb): IPhysicalWorldJointTrackingRole => {
        const contact: boolean = limb.contacts?.includes(joint.child) ?? false;
        const chained: boolean = limb.chain.includes(joint.child);
        return {
          chained,
          member: chained || contact,
          foot: limb.bone === joint.child || contact,
          first: limb.chain[0] === joint.child,
        };
      }),
      reference: preparePhysicalStanceJointTargetCompute({
        parentFrame: joint.parentFrame.rotation,
        childFrame: joint.childFrame.rotation,
      }),
      configure: prepareConfigurePhysicalJointMotor({
        world,
        joint,
      }),
    }),
  );
  return (
    scope: AutoMovieEnginePhysicalWorldJointTracking.IScope,
  ): IAutoMoviePhysicalSimulationInput.IDiagnostic[] => {
    const {
    step,
    recovery,
    time: t,
    target,
    effort,
    authoredGoals,
    goals,
    dynamic,
    actuation,
    assessment,
    rooted,
    gravity,
  }: AutoMovieEnginePhysicalWorldJointTracking.IScope = scope;
    const diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [];
    const state: IAutoMoviePhysicalRecoveryState | undefined =
    recovery[body.id];
  // Each limb's lift, swing and recovery this substep, by its place.
    const lifted: readonly string[] =
    physicalRecoveryLifted(state);
    const swinging: readonly boolean[] = limbs.map(({ bone }): boolean =>
      lifted.includes(bone),
    );
    const swings: readonly (IAutoMovieStepPlanner.IStep | undefined)[] =
    limbs.map(({ swing }) => swing(state));
    const recovering: readonly boolean[] = limbs.map(
    ({ bone }, limb): boolean =>
      swings[limb] !== undefined || state?.offsets[bone] !== undefined,
  );
    for (const [
    index,
    { joint, native, roles, reference: referenceOf, configure },
  ] of joints.entries()) {
      if (!dynamic.includes(joint.child)) continue;
      const { parent, child }: AutoMovieEngineXpbdJoint = native;
      const parentRotation = parent.rotation();
      const parentFrame: IAutoMovieRigidTransform["rotation"] =
      multiply(
        parentRotation,
        joint.parentFrame.rotation,
      );
      const childRotation = child.rotation();
      const childFrame: IAutoMovieRigidTransform["rotation"] =
      multiply(
        childRotation,
        joint.childFrame.rotation,
      );
    // Under internal actuation a stance limb, any limb not lifted for a
    // swing, sets its joints' references by their role
    // (`AutoMovieEnginePhysicalStanceJointTarget`): a planted foot holds the world
    // orientation latched when its stance began, against the actual parent,
    // so a leaning shank does not tip it onto an edge; the leg's first joint
    // holds the trunk at its intended world orientation over the actual
    // thigh (Yin, Loken and van de Panne 2007, Section 3.2); the rest keep
    // the goal posture refit to the present footholds.
      const stance: IPhysicalWorldJointTrackingRole | undefined = actuation
        ? roles.find((role, limb): boolean => !swinging[limb] && role.member)
        : undefined;
      const planted: boolean = stance?.foot === true;
    // A swinging foot is held at its authored world orientation, level,
    // apart from its path, so a toe or heel neither drags nor strikes first
    // (Pratt et al., M2V2, Section VII-D1).
      const level: boolean =
      !!actuation &&
      roles.some((role, limb): boolean => swinging[limb]! && role.foot);
      const parentSpin: IAutoMovieVector3 = parent.angvel();
      const childSpin: IAutoMovieVector3 = child.angvel();
      const reference: AutoMovieEnginePhysicalStanceJointTarget.IResult =
      referenceOf({
        actual: {
          parent: parentRotation,
          child: childRotation,
          parentSpin,
          childSpin,
        },
        goal: {
          parent: goals[joint.parent]!.pose.rotation,
          child: goals[joint.child]!.pose.rotation,
          parentSpin: goals[joint.parent]!.angularVelocity,
          childSpin: goals[joint.child]!.angularVelocity,
        },
        ...(planted || level
          ? {
              role: "planted" as const,
              latched:
                (planted
                  ? assessment?.state.seating?.[joint.child]?.anchor?.rotation
                  : undefined) ?? authoredGoals[joint.child]!.pose.rotation,
            }
          : stance?.first === true
            ? {
                role: "hip" as const,
                intended: {
                  rotation: authoredGoals[joint.parent]!.pose.rotation,
                  spin: authoredGoals[joint.parent]!.angularVelocity,
                },
                // The hip strategy's axis, along which the stance hips
                // release the trunk.
                ...(rooted.release ? { release: rooted.release } : {}),
              }
            : { role: "posture" as const }),
      });
      const inv: IAutoMovieRigidTransform["rotation"] =
      inverse(parentFrame);
      const rate: IAutoMovieVector3 = rotateVector(
        inv,
        subtract(childSpin, parentSpin),
      );
    // A lifted swing starts from the leg's present state, its rates as
    // well as its angles: through the fade its joints' reference rates are
    // drawn from their actual rates toward the path's, as their angles are
    // (`AutoMovieEnginePhysicalSwingReference`), since a swing
    // trajectory is planned from the foot's present position and velocity
    // (Khadiv et al. 2017, Section III-B; TSID `remove_contact`). A rate
    // reference left at the path's first, near rest, would have the joints'
    // damping hold back a leg the advancing pelvis is turning, pressing the
    // lifted foot back into the floor.
      const swing: IAutoMovieStepPlanner.IStep | undefined =
      swings[
        roles.findIndex(
          (role, limb): boolean => swinging[limb]! && role.member,
        )
      ];
      const targetVelocity: IAutoMovieVector3 = swing
        ? ratePhysicalSwingReference({
            actual: rate,
            path: reference.velocity,
            time: t - swing.start,
          })
        : reference.velocity;
      const moving: boolean = roles.some(
        (role, limb): boolean => recovering[limb]! && role.chained,
      );
      const strength: number = physicalJointEffort({
      effort: effort.strength,
      override:
        target.jointStrength && Object.hasOwn(target.jointStrength, joint.id)
          ? target.jointStrength[joint.id]!
          : undefined,
      recovery: moving ? recoveryStrength : undefined,
      softenedEnd: child.softened,
      time: t,
      compliance: body.complianceStrength,
    });
      const result: AutoMovieEnginePhysics.IConfigurePhysicalJointMotorResult =
      configure({
        current: multiply(inv, childFrame),
        target: reference.target,
        velocity: rate,
        targetVelocity,
        strength,
        feedForward: add(
          gravity.joints[index] ?? { x: 0, y: 0, z: 0 },
          actuation?.[index] ?? { x: 0, y: 0, z: 0 },
        ),
      });
      for (const [axis, motor] of result.motors.entries())
      native.motors[axis] = motor;
      if (
      result.saturated.length > 0 &&
      Math.abs(t * frameRate - step) < 1e-7
    )
      diagnostics.push({
        time: t,
        body: body.id,
        joint: joint.id,
        error: result.error,
        saturated: result.saturated,
      });
    }
    return diagnostics;
  };
}
