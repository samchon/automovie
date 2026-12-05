import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMoviePhysicalGravityTorques,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalRootTracking } from "./AutoMovieEnginePhysicalRootTracking";
import { AutoMovieEnginePhysicalStanceJointTarget } from "./AutoMovieEnginePhysicalStanceJointTarget";
import { AutoMovieEnginePhysicalSwingReference } from "./AutoMovieEnginePhysicalSwingReference";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";

/** The joints' phase's inputs. */
export namespace AutoMovieEnginePhysicalWorldJointTracking {
  /**
   * Drive a tracked body's dynamic joints this substep.
   *
   * Each motor gets its role's reference, its strength and its feed-forward.
   *
   * @param fixed The world, the run and its binding, and the body.
   * @returns The substep tracker: from the earlier phases' decisions, it sets
   *   the motors and returns the saturated ones at a cache instant.
   */
  export function prepareTrack(
    fixed: IFixed,
  ): (scope: IScope) => IAutoMoviePhysicalSimulationInput.IDiagnostic[] {
    const { world, input, bound, body }: IFixed = fixed;
    const { rate: frameRate } = input;
    const at: number = bound.ids.indexOf(body.id);
    const recoveryStrength: number = body.balance?.jointStrength ?? 1;
    const limbs: readonly ITrackLimb[] = (
      body.balance?.pattern.limbs ?? []
    ).map((limb): ITrackLimb => ({
      bone: limb.bone,
      swing: AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing(limb.bone),
    }));
    const joints: readonly ITrackJoint[] = body.profile.joints.map(
      (joint, index): ITrackJoint => ({
        joint,
        native: bound.joints[at]![index]!,
        roles: (body.balance?.pattern.limbs ?? []).map((limb): ITrackRole => {
          const contact: boolean = limb.contacts?.includes(joint.child) ?? false;
          const chained: boolean = limb.chain.includes(joint.child);
          return {
            chained,
            member: chained || contact,
            foot: limb.bone === joint.child || contact,
            first: limb.chain[0] === joint.child,
          };
        }),
        reference: AutoMovieEnginePhysicalStanceJointTarget.prepareCompute({
          parentFrame: joint.parentFrame.rotation,
          childFrame: joint.childFrame.rotation,
        }),
        configure: AutoMovieEnginePhysics.prepareConfigurePhysicalJointMotor({
          world,
          joint,
        }),
      }),
    );
    return (
      scope: IScope,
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
    }: IScope = scope;
      const diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [];
      const state: IAutoMoviePhysicalRecoveryState | undefined =
      recovery[body.id];
    // Each limb's lift, swing and recovery this substep, by its place.
      const lifted: readonly string[] =
      AutoMovieEnginePhysics.physicalRecoveryLifted(state);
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
        AutoMovieEngineQuaternion.multiply(
          parentRotation,
          joint.parentFrame.rotation,
        );
        const childRotation = child.rotation();
        const childFrame: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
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
        const stance: ITrackRole | undefined = actuation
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
        AutoMovieEngineQuaternion.inverse(parentFrame);
        const rate: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          inv,
          AutoMovieEngineVector3.subtract(childSpin, parentSpin),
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
          ? AutoMovieEnginePhysicalSwingReference.rate({
              actual: rate,
              path: reference.velocity,
              time: t - swing.start,
            })
          : reference.velocity;
        const moving: boolean = roles.some(
          (role, limb): boolean => recovering[limb]! && role.chained,
        );
        const strength: number = AutoMovieEnginePhysics.physicalJointEffort({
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
          current: AutoMovieEngineQuaternion.multiply(inv, childFrame),
          target: reference.target,
          velocity: rate,
          targetVelocity,
          strength,
          feedForward: AutoMovieEngineVector3.add(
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

  /** What no substep of the joints' phase changes. */
  export interface IFixed {
    /** The solver world. */
    world: AutoMovieEngineXpbdWorld;

    /** The run's input. */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /** The run's binding. */
    bound: IAutoMovieEnginePhysicalBinding;

    /** The body. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
  }

  /** What the joints' phase reads of the substep. */
  export interface IScope {
    /** The enclosing cache interval. */
    step: number;

    /** Each body's recovery state. */
    recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;

    /** The substep's local second. */
    time: number;

    /** The body's sampled target. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its target at the balance's effort. */
    effort: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its authored goals. */
    authoredGoals: Readonly<
      Record<string, IAutoMovieSamplePhysicalTarget.IResult>
    >;

    /** Its goals, played or authored. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;

    /** Its dynamically owned segments. */
    dynamic: readonly string[];

    /** The internal actuation's accumulated moments, in profile joint order. */
    actuation: readonly (IAutoMovieVector3 | undefined)[] | undefined;

    /** The balance's assessment, if it ran. */
    assessment: IAutoMovieAdvancePhysicalBalance.IResult | undefined;

    /** What the root's tracking left the joints. */
    rooted: AutoMovieEnginePhysicalRootTracking.IResult;

    /** The gravity compensation's joint moments. */
    gravity: IAutoMoviePhysicalGravityTorques.IResult;
  }

  /** A pattern limb with its prepared recovery swing. */
  interface ITrackLimb {
    /** The pattern limb's bone. */
    bone: string;

    /** The limb's prepared recovery swing. */
    swing: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalRecoveryLimbSwing
    >;
  }

  /** A joint's part in one limb of the balance's pattern. */
  interface ITrackRole {
    /** Its child is in the limb's chain. */
    chained: boolean;

    /** Its child is in the limb's chain or contacts. */
    member: boolean;

    /** Its child is the limb's endpoint or a contact. */
    foot: boolean;

    /** Its child is the chain's first. */
    first: boolean;
  }

  interface ITrackJoint {
    joint: IAutoMoviePhysicalJoint;
    native: AutoMovieEngineXpbdJoint;
    roles: readonly ITrackRole[];
    reference: ReturnType<
      typeof AutoMovieEnginePhysicalStanceJointTarget.prepareCompute
    >;
    configure: ReturnType<
      typeof AutoMovieEnginePhysics.prepareConfigurePhysicalJointMotor
    >;
  }
}
