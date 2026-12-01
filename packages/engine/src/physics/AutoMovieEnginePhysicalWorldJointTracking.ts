import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieConfigurePhysicalJointMotor,
  IAutoMovieEntry,
  IAutoMoviePhysicalGravityTorques,
  IAutoMoviePhysicalRecoveryPolicy,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import { AutoMovieEnginePhysicalStanceJointTarget } from "./AutoMovieEnginePhysicalStanceJointTarget";
import { AutoMovieEnginePhysicalSwingReference } from "./AutoMovieEnginePhysicalSwingReference";
import { AutoMovieEnginePhysicalRootTracking } from "./AutoMovieEnginePhysicalRootTracking";

/** The joints' phase's inputs. */
export namespace AutoMovieEnginePhysicalWorldJointTracking {
  /**
   * Drive a tracked body's dynamic joints this substep (`trackPhysicalWorld`):
   * each joint's reference by its role in the stance or the swing, its strength
   * and its feed-forward, configured on its motor.
   *
   * @param scope The world, the run and its binding, the body and what this
   *   substep's earlier phases decided for it.
   */
  export function track(
    scope: AutoMovieEnginePhysicalWorldJointTracking.IScope,
  ): void {
    const {
      world,
      input,
      bound,
      step,
      softened,
      diagnostics,
      recovery,
      seconds,
      body,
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
    const at: number = bound.ids.indexOf(body.id);
    for (const joint of body.profile.joints) {
      if (!dynamic.includes(joint.child)) continue;
      const parent: AutoMovieEngineXpbdBody = bound.segments[at]!.find(
        (entry) => entry.key === joint.parent,
      )!.value;
      const child: AutoMovieEngineXpbdBody = bound.segments[at]!.find(
        (entry) => entry.key === joint.child,
      )!.value;
      const parentFrame: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          parent.rotation(),
          joint.parentFrame.rotation,
        );
      const childFrame: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          child.rotation(),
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
      const swinging: readonly string[] = AutoMovieEnginePhysics.physicalRecoveryLifted(
        recovery[body.id],
      );
      const stance:
        | IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number]
        | undefined = actuation
        ? body.balance?.pattern.limbs.find(
            (
              limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
            ): boolean =>
              !swinging.includes(limb.bone) &&
              (limb.chain.includes(joint.child) ||
                (limb.contacts?.includes(joint.child) ?? false)),
          )
        : undefined;
      const planted: boolean =
        !!stance &&
        (stance.bone === joint.child ||
          (stance.contacts?.includes(joint.child) ?? false));
      // A swinging foot is held at its authored world orientation, level,
      // apart from its path, so a toe or heel neither drags nor strikes first
      // (Pratt et al., M2V2, Section VII-D1).
      const level: boolean =
        !!actuation &&
        (body.balance?.pattern.limbs.some(
          (
            limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
          ): boolean =>
            swinging.includes(limb.bone) &&
            (limb.bone === joint.child ||
              (limb.contacts?.includes(joint.child) ?? false)),
        ) ??
          false);
      const reference: AutoMovieEnginePhysicalStanceJointTarget.IResult =
        AutoMovieEnginePhysicalStanceJointTarget.compute({
          parentFrame: joint.parentFrame.rotation,
          childFrame: joint.childFrame.rotation,
          actual: {
            parent: parent.rotation(),
            child: child.rotation(),
            parentSpin: parent.angvel(),
            childSpin: child.angvel(),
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
            : stance !== undefined && stance.chain[0] === joint.child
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
        AutoMovieEngineVector3.subtract(child.angvel(), parent.angvel()),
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
      const own:
        | IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number]
        | undefined = body.balance?.pattern.limbs.find(
        (
          limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
        ): boolean =>
          swinging.includes(limb.bone) &&
          (limb.chain.includes(joint.child) ||
            (limb.contacts?.includes(joint.child) ?? false)),
      );
      const swing: IAutoMovieStepPlanner.IStep | undefined = own
        ? AutoMovieEnginePhysics.physicalRecoveryLimbSwing(recovery[body.id], own.bone)
        : undefined;
      const targetVelocity: IAutoMovieVector3 = swing
        ? AutoMovieEnginePhysicalSwingReference.rate({
            actual: rate,
            path: reference.velocity,
            elapsed: seconds - swing.start,
          })
        : reference.velocity;
      const moving: boolean =
        body.balance?.pattern.limbs.some(
          (
            limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
          ): boolean =>
            (AutoMovieEnginePhysics.physicalRecoveryLimbSwing(recovery[body.id], limb.bone) !==
              undefined ||
              recovery[body.id]?.offsets[limb.bone] !== undefined) &&
            limb.chain.includes(joint.child),
        ) ?? false;
      const strength: number = AutoMovieEnginePhysics.physicalJointEffort({
        effort: effort.strength,
        override:
          target.jointStrength && Object.hasOwn(target.jointStrength, joint.id)
            ? target.jointStrength[joint.id]!
            : undefined,
        recovery: moving ? (body.balance!.jointStrength ?? 1) : undefined,
        softenedUntil: softened.find(
          (entry) => entry.key === `${body.id}/${joint.child}`,
        )?.value,
        seconds,
        compliance: body.complianceStrength,
      });
      const result: IAutoMovieConfigurePhysicalJointMotor.IResult =
        AutoMovieEnginePhysics.configurePhysicalJointMotor({
          world,
          native: bound.joints[at]!.find((entry) => entry.key === joint.id)!.value,
          joint,
          current: AutoMovieEngineQuaternion.multiply(inv, childFrame),
          target: reference.target,
          velocity: rate,
          targetVelocity,
          strength,
          feedForward: AutoMovieEngineVector3.add(
            gravity.joints.find((entry) => entry.key === joint.id)?.value ?? { x: 0, y: 0, z: 0 },
            actuation?.find((entry) => entry.key === joint.id)?.value ?? { x: 0, y: 0, z: 0 },
          ),
        });
      if (
        result.saturated.length > 0 &&
        Math.abs(seconds * input.rate - step) < 1e-7
      )
        diagnostics.push({
          seconds,
          body: body.id,
          joint: joint.id,
          error: result.error,
          saturated: result.saturated,
        });
    }
  }

  /** What the joints' phase reads of the substep. */
  export interface IScope {
    /** The solver world. */
    world: AutoMovieEngineXpbdWorld;

    /** The run's input. */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /** The run's binding. */
    bound: IAutoMovieEnginePhysicalBinding;

    /** The enclosing cache interval. */
    step: number;

    /** The softened tracking's end seconds, by body/bone key. */
    softened: readonly IAutoMovieEntry<string, number>[];

    /** Where saturated motors are recorded. */
    diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[];

    /** Each body's recovery state. */
    recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;

    /** The substep's local seconds. */
    seconds: number;

    /** The body. */
    body: IAutoMoviePhysicalSimulationInput.IBody;

    /** Its sampled target. */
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

    /** The internal actuation's accumulated moments, by joint. */
    actuation:
      | readonly IAutoMovieEntry<string, IAutoMovieVector3>[]
      | undefined;

    /** The balance's assessment, if it ran. */
    assessment: IAutoMovieAdvancePhysicalBalance.IResult | undefined;

    /** What the root's tracking left the joints. */
    rooted: AutoMovieEnginePhysicalRootTracking.IResult;

    /** The gravity compensation's joint moments. */
    gravity: IAutoMoviePhysicalGravityTorques.IResult;
  }
}
