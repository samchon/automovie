import type { IAutoMoviePhysicalBalance, IAutoMoviePhysicalSupportPatch, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { add, dot } from "../vectors/vector3";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { preparePhysicalBalanceAssess } from "./preparePhysicalBalanceAssess";
import { PHYSICAL_STANCE_BALANCE_FADE } from "../physical-stance/PHYSICAL_STANCE_BALANCE_FADE";
import { PHYSICAL_STANCE_BALANCE_MARGIN } from "../physical-stance/PHYSICAL_STANCE_BALANCE_MARGIN";
import { PHYSICAL_STANCE_BALANCE_UNLOAD } from "../physical-stance/PHYSICAL_STANCE_BALANCE_UNLOAD";
import { physicalRecoveryLifted } from "../physical-recovery-steps/physicalRecoveryLifted";
import { physicalRecoverySwing } from "../physical-recovery-steps/physicalRecoverySwing";
import { preparePhysicalStanceHipInertia } from "../physical-stance/preparePhysicalStanceHipInertia";
import { preparePhysicalStanceSwingLeg } from "../physical-stance/preparePhysicalStanceSwingLeg";
import { preparePhysicalStanceSwingMomentum } from "../physical-stance/preparePhysicalStanceSwingMomentum";
import { spinPhysicalStanceSwing } from "../physical-stance/spinPhysicalStanceSwing";
import { swingPhysicalStanceSwingBound } from "../physical-stance/swingPhysicalStanceSwingBound";
import { tippingPhysicalStanceBalance } from "../physical-stance/tippingPhysicalStanceBalance";
import { PHYSICAL_BALANCE_STANCE_IMPLEMENTATION_TIP } from "./PHYSICAL_BALANCE_STANCE_IMPLEMENTATION_TIP";

/** Prepare the native stance's support, swing demand and optional recovery step. */

export function preparePhysicalBalanceStanceImplementation(
  fixed: Pick<
    AutoMovieEnginePhysicalBalanceTypes.ISense,
    "profile" | "limbs" | "legMass" | "policy" | "gravity"
  >,
): (
  input: AutoMovieEnginePhysicalBalance.IStanceInput,
) => AutoMovieEnginePhysicalBalance.IStance {
  // The policy's force bound over the heaviest leg less its weight.
  const heaviest: number = Math.max(
    ...fixed.limbs.map(
      (_limb: AutoMovieEnginePhysicalBalanceTypes.ILimb, place: number): number =>
        fixed.legMass(place),
    ),
  );
  const bound: number = fixed.policy.maximumForce / heaviest - fixed.gravity;
  const swingLegs = fixed.limbs.map((limb) =>
    preparePhysicalStanceSwingLeg(fixed.profile, limb),
  );
  const momentum = preparePhysicalStanceSwingMomentum(
    fixed.profile,
  );
  const inertia = preparePhysicalStanceHipInertia(
    fixed.profile,
  );
  const assess = preparePhysicalBalanceAssess({
    gravity: fixed.gravity,
    pattern: fixed.policy.pattern,
    maximumStep: fixed.policy.maximumStep,
    margin: fixed.policy.margin,
    swingDuration: fixed.policy.duration,
    inset: PHYSICAL_STANCE_BALANCE_MARGIN,
  });
  return (
    input: AutoMovieEnginePhysicalBalance.IStanceInput,
  ): AutoMovieEnginePhysicalBalance.IStance => {
    const { state, sense } = input;
    const lifted: string[] = physicalRecoveryLifted(
      state,
    );
    const planted: IAutoMoviePhysicalSupportPatch[] = sense.limbs.flatMap(
      (limb, place) =>
        lifted.includes(limb.bone) ? [] : [sense.footprint(place, state)],
    );
    const plane: number =
    planted.length > 0
      ? Math.min(
          ...planted.flatMap((support: (typeof planted)[number]): number[] =>
            support.points.map(
              (point: (typeof support.points)[number]): number => point.y,
            ),
          ),
        )
      : sense.floor;

  // The swing's peak acceleration: the hip's declared torque at the endpoint
  // (`AutoMovieEnginePhysicalStanceSwing.swingBound`), under the policy's force bound over
  // the heaviest leg less its weight; the swing lasts at least
  // `AutoMovieEnginePhysicalBalance.MINIMUM_SWING`.
    const legs = swingLegs.map((read) => read(sense.segments));
    const leg = legs.reduce((a, b) => (b.mass > a.mass ? b : a));
    const omega: number = Math.sqrt(
      sense.gravity / Math.max(1e-6, sense.center.y - plane),
    );

  // The body's rotation counts in its capture point (`AutoMovieEnginePhysicalStanceBalance`
  // `.momentum`, `.spin`).
    const angular: IAutoMovieVector3 =
    momentum(sense.segments, sense.center);
    const spin: IAutoMovieVector3 = spinPhysicalStanceSwing(
      angular,
      omega,
      sense.profile.mass,
      sense.gravity,
    );
    const peak: number = Math.min(
      bound,
      swingPhysicalStanceSwingBound({
        effective: leg.mass,
        length: leg.length,
        torque: leg.torque,
      }),
    );

  // The landed foot's bearing share while it ramps in after a step: until it
  // is in, the next step is not decided (`AutoMovieEnginePhysicalStanceBalance.ready`). A
  // foot whose share never ramps in stops holding the decision back after
  // `UNLOAD`.
    const landing: number | undefined = (() => {
    const last = state.landings?.[state.landings.length - 1];
    const seat = last ? state.seating?.[last.bone] : undefined;
    return last &&
      seat &&
      (seat.bearing ?? 1) < 1 &&
      sense.time - last.time < PHYSICAL_STANCE_BALANCE_UNLOAD
      ? (seat.bearing ?? 0)
      : undefined;
  })();

  // The tilt guard: a step is asked for once the trunk would pass the hip
  // strategy's range within a pendulum time, even with the capture point
  // inside, read from the centroidal momentum at the same time as the
  // capture point (`AutoMovieEnginePhysicalStanceBalance.tipping`).
    const upNow: IAutoMovieVector3 = rotateVector(
      sense.root.body.rotation(),
      { x: 0, y: 1, z: 0 },
    );
    const upPlanned: IAutoMovieVector3 = rotateVector(
      sense.targets[sense.root.segment.bone]!.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const tilt: number = Math.acos(
      Math.max(-1, Math.min(1, dot(upNow, upPlanned))),
    );
    const tipping: boolean =
    landing === undefined &&
    tippingPhysicalStanceBalance({
      tilt,
      momentum: angular,
      inertia: inertia(sense.segments, sense.center),
      omega,
      range: PHYSICAL_BALANCE_STANCE_IMPLEMENTATION_TIP,
    });

  // The stance feet's heading, as each was latched when its stance began:
  // the frame a step is expressed in and the side a stepping limb keeps
  // (Pratt et al., M2V2, Section VII-C), not the trunk's, which turns with a
  // push. The authored stance faces +z; each foot's latched turn from its
  // authored rotation turns that.
    const heading: IAutoMovieVector3 = (() => {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const swinging = physicalRecoverySwing(state);
    for (const limb of sense.limbs) {
      const anchor = state.seating?.[limb.bone]?.anchor;
      const goal: IAutoMovieRigidTransform | undefined =
        sense.targets[limb.bone];
      if (!anchor || !goal || swinging.some((step) => step.bone === limb.bone))
        continue;
      sum = add(
        sum,
        rotateVector(
          multiply(
            anchor.rotation,
            inverse(goal.rotation),
          ),
          { x: 0, y: 0, z: 1 },
        ),
      );
    }
    if (Math.hypot(sum.x, sum.z) > 0) return { x: sum.x, y: 0, z: sum.z };
    const forward: IAutoMovieVector3 = rotateVector(
      multiply(
        sense.root.body.rotation(),
        inverse(
          sense.targets[sense.root.segment.bone]!.rotation,
        ),
      ),
      { x: 0, y: 0, z: 1 },
    );
    return { x: forward.x, y: 0, z: forward.z };
  })();

  // The step's timing from the leg: its unloading ramp and the quickest
  // swing its hip allows, and the landed foot's ramp-in after it, the same
  // fade, before the new foot bears (Herzog et al. 2016, Section 5.3). The
  // clearance is lowered to fit the transfer's time
  // (`AutoMovieEnginePhysicalStanceSwing.clearance`), so the transfer sets it.
    const timing: AutoMovieEnginePhysicalBalance.ITiming | undefined =
    peak > 0
      ? {
          ramp: PHYSICAL_STANCE_BALANCE_FADE,
          acceleration: peak,
          height: 0,
          landing: PHYSICAL_STANCE_BALANCE_FADE,
        }
      : undefined;
    const command: AutoMovieEnginePhysicalIcpPlannerTools.IFloor | undefined =
    state.pressure?.command;
    return {
    lifted,
    planted,
    plane,
    omega,
    heading,
    spin,
    ...(landing !== undefined ? { landing } : {}),
    tilt,
    tipping,
    ...(timing ? { timing } : {}),
    ...(command ? { command } : {}),
    ask: (
      supports: IAutoMoviePhysicalSupportPatch[],
      unavailable: readonly string[],
      forced: boolean,
      swing: IAutoMoviePhysicalBalance.IAssessInput["swing"],
      pair?: readonly [string, string],
    ): IAutoMoviePhysicalBalance.IResult =>
      assess({
        center: sense.center,
        velocity: sense.velocity,
        floor: plane,
        supports,
        spin,
        heading,
        ...(forced ? { force: true } : {}),
        ...(swing ? { swing } : {}),
        ...(state.landings?.length
          ? { recent: state.landings[state.landings.length - 1]!.bone }
          : {}),
        ...(command
          ? { pressure: { x: command.x, y: plane, z: command.z } }
          : {}),
        unavailable,
        ...(pair ? { pair } : {}),
      }),
  };
  };
}
