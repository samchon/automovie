import type {
  IAutoMovieFootfallPattern,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalRootDemand } from "../../physics/dynamics/AutoMovieCorePhysicalRootDemand";
import type { AutoMovieCorePhysicalIcpController } from "../../physics/solver/AutoMovieCorePhysicalIcpController";
import type { AutoMovieCorePhysicalRootServo } from "../../physics/solver/AutoMovieCorePhysicalRootServo";
import type { AutoMovieCorePhysicalRootTracking } from "../../physics/solver/AutoMovieCorePhysicalRootTracking";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import { initializePhysicalIcpController } from "../icp-controller/initializePhysicalIcpController";
import { preparePhysicalRootDemand } from "../physical-root-demand/preparePhysicalRootDemand";
import { preparePhysicalRootServo } from "../physical-root-servo/preparePhysicalRootServo";
import { preparePhysicalRootExternal } from "../physical-target-tracking/preparePhysicalRootExternal";
import { add } from "../vectors/vector3";
import type { IPhysicalRootTrackingWrench } from "./IPhysicalRootTrackingWrench";
import type { PhysicalRootSupportWrench } from "./PhysicalRootSupportWrench";
import { physicalRootMoment } from "./physicalRootMoment";
import { preparePhysicalRootSubmit } from "./preparePhysicalRootSubmit";
import { preparePhysicalRootSwingHip } from "./preparePhysicalRootSwingHip";

/** Prepare the root's tracking under internal actuation or an external wrench. */
export function preparePhysicalRootTracking(
  prepared: AutoMovieCorePhysicalRootTracking.IPrepareInput,
): (
  input: AutoMovieCorePhysicalRootTracking.IInput,
) => AutoMovieCorePhysicalRootTracking.IResult {
  const { settings, body, bound, base } = prepared;
  const external = preparePhysicalRootExternal({
    settings,
    body,
    dt: prepared.dt,
  });
  const at: number = bound.ids.indexOf(body.id);
  const segments: readonly AutoMovieCoreXpbdBody[] = bound.segments[at]!;
  const joints: readonly AutoMovieCoreXpbdJoint[] = bound.joints[at]!;
  const patterned: readonly IAutoMovieFootfallPattern.ILimb[] | undefined = (
    body.supportTracking?.pattern ?? body.balance?.pattern
  )?.limbs;
  const limbs: readonly IAutoMovieFootfallPattern.ILimb[] = patterned ?? [];
  const servoOf: ReturnType<
    typeof AutoMovieCorePhysicalRootServo.prepareCompute
  > = preparePhysicalRootServo({
    body,
    base,
    dt: prepared.dt,
  });
  const demandOf: ReturnType<
    typeof AutoMovieCorePhysicalRootDemand.prepareCompute
  > = preparePhysicalRootDemand({
    settings,
    body,
    segments,
    base,
    root: bound.bones[at]![bound.order[at]![0]!]!,
    limbs,
    dt: prepared.dt,
  });
  const swingHips: readonly ((
    torques: readonly (IAutoMovieVector3 | undefined)[],
  ) => IAutoMovieVector3)[] = limbs.map(
    (limb: IAutoMovieFootfallPattern.ILimb) =>
      preparePhysicalRootSwingHip(body, joints, limb),
  );
  const submit: ReturnType<typeof preparePhysicalRootSubmit> = preparePhysicalRootSubmit(
    prepared,
    limbs,
    segments,
  );
  return (
    input: AutoMovieCorePhysicalRootTracking.IInput,
  ): AutoMovieCorePhysicalRootTracking.IResult => {
    const { rootDynamic, rootIntent, actuation } = input;

  // The limbs a recovery swing has lifted, the swing's first.
    const swinging: readonly string[] = input.recoveryBones ?? [];
    const strength: number = input.target.strength;
    const rootGoal: IAutoMovieVector3 = add(
      rootIntent.pose.position,
      input.rootShift ?? { x: 0, y: 0, z: 0 },
    );
    const servo: AutoMovieCorePhysicalRootServo.IResult =
    servoOf({
      rootDynamic,
      rootIntent,
      strength,
      internal: !!actuation,
      ...(input.seating ? { seating: input.seating } : {}),
      ...(input.planted ? { planted: input.planted } : {}),
      swinging,
    });
    if (actuation && rootDynamic) {
      const stance: number[] = patterned!.flatMap(
      (
        limb: IAutoMovieFootfallPattern.ILimb,
        place: number,
      ): number[] =>
        !swinging.includes(limb.bone) &&
        !input.target.unavailableSupports?.includes(limb.bone) &&
        (input.target.supportStrength?.[limb.bone] ?? 1) > 0
          ? [place]
          : [],
    );

    // The capture-point controller is initialized whenever its walking state
    // changes, as IHMC initializes it on every new ICP plan
    // (`LinearMomentumRateControlModule.updateICPControllerState` l.530-538,
    // `ICPController.initialize` l.232-236): here, when the swinging limbs
    // change.
      const key: string = swinging.join("+");
      const icp: AutoMovieCorePhysicalIcpController.IState | undefined =
      input.icp
        ? input.icp.key === key
          ? input.icp
          : initializePhysicalIcpController(input.icp)
        : undefined;
      const demand: AutoMovieCorePhysicalRootDemand.IResult =
      demandOf({
        rootIntent,
        rootGoal,
        strength,
        stance,
        ...(input.seating ? { seating: input.seating } : {}),
        ...(input.planted ? { planted: input.planted } : {}),
        ...(input.center ? { center: input.center } : {}),
        ...(input.landed !== undefined ? { landed: input.landed } : {}),
        ...(input.integral ? { integral: input.integral } : {}),
        ...(icp
          ? {
              icp: {
                state: icp,
                ...(input.desired ? { desired: input.desired } : {}),
              },
            }
          : {}),
        ...(input.omega !== undefined ? { omega: input.omega } : {}),
        ...(input.pushed !== undefined ? { pushed: input.pushed } : {}),
        supports: input.supports,
        swinging,
        moment: physicalRootMoment({
          trunk: servo.orientation,
          swings: swinging.map(
            (bone: string): IAutoMovieVector3 =>
              swingHips[
                limbs.findIndex(
                  (limb: IAutoMovieFootfallPattern.ILimb): boolean =>
                    limb.bone === bone,
                )
              ]?.(actuation) ?? { x: 0, y: 0, z: 0 },
          ),
        }),
        orientation: servo.orientation,
        intended: servo.intended,
        goals: input.goals,
        t: input.t,
      });
      const supportWrench: PhysicalRootSupportWrench | undefined = submit(
        input,
        stance,
        demand.wrench,
      );
      return {
      ...(demand.release ? { release: demand.release } : {}),
      ...(input.integral && demand.integral
        ? { integral: demand.integral }
        : {}),
      ...(input.icp && demand.icp ? { icp: { ...demand.icp, key } } : {}),
      ...(supportWrench ? { supportWrench } : {}),
      ...(demand.trace ? { trace: demand.trace } : {}),
    };
    }
    if (rootDynamic && !actuation) {
      const wrench: IPhysicalRootTrackingWrench = external({
        base,
        rootGoal,
        rootIntent,
        strength,
        orientation: servo.orientation,
        gravity: input.gravity,
      });
      base.addForce(wrench.force);
      base.addTorque(wrench.torque);
    }
    return {};
  };
}
