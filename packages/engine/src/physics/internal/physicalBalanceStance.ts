import type {
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalSupportPatch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../AutoMovieEnginePhysicalIcpPlannerTools";
import { AutoMovieEnginePhysicalStanceBalance } from "../AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysicalStanceHip } from "../AutoMovieEnginePhysicalStanceHip";
import { AutoMovieEnginePhysicalStanceSwing } from "../AutoMovieEnginePhysicalStanceSwing";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * The stance physicalBalanceStance reads, and its constant.
 */
export namespace physicalBalanceStance {
  /*
   * The trunk tilt past which a step is asked for, radians: the hip strategy's
   * range (Stephens 2011, Table 4.1).
   */
  export const TIP: number = 0.5;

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
      AutoMovieEnginePhysicalStanceSwing.prepareSwingLeg(fixed.profile, limb),
    );
    const momentum = AutoMovieEnginePhysicalStanceSwing.prepareMomentum(
      fixed.profile,
    );
    const inertia = AutoMovieEnginePhysicalStanceHip.prepareInertia(
      fixed.profile,
    );
    const assess = AutoMovieEnginePhysicalBalance.prepareAssess({
      gravity: fixed.gravity,
      pattern: fixed.policy.pattern,
      maximumStep: fixed.policy.maximumStep,
      margin: fixed.policy.margin,
      swingDuration: fixed.policy.duration,
      inset: AutoMovieEnginePhysicalStanceBalance.MARGIN,
    });
    return (
      input: AutoMovieEnginePhysicalBalance.IStanceInput,
    ): AutoMovieEnginePhysicalBalance.IStance => {
      const { state, sense } = input;
      const lifted: string[] = AutoMovieEnginePhysics.physicalRecoveryLifted(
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
      const spin: IAutoMovieVector3 = AutoMovieEnginePhysicalStanceSwing.spin(
        angular,
        omega,
        sense.profile.mass,
        sense.gravity,
      );
      const peak: number = Math.min(
        bound,
        AutoMovieEnginePhysicalStanceSwing.swingBound({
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
        sense.time - last.time < AutoMovieEnginePhysicalStanceBalance.UNLOAD
        ? (seat.bearing ?? 0)
        : undefined;
    })();

    // The tilt guard: a step is asked for once the trunk would pass the hip
    // strategy's range within a pendulum time, even with the capture point
    // inside, read from the centroidal momentum at the same time as the
    // capture point (`AutoMovieEnginePhysicalStanceBalance.tipping`).
      const upNow: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        sense.root.body.rotation(),
        { x: 0, y: 1, z: 0 },
      );
      const upPlanned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        sense.targets[sense.root.segment.bone]!.rotation,
        { x: 0, y: 1, z: 0 },
      );
      const tilt: number = Math.acos(
        Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(upNow, upPlanned))),
      );
      const tipping: boolean =
      landing === undefined &&
      AutoMovieEnginePhysicalStanceBalance.tipping({
        tilt,
        momentum: angular,
        inertia: inertia(sense.segments, sense.center),
        omega,
        range: physicalBalanceStance.TIP,
      });

    // The stance feet's heading, as each was latched when its stance began:
    // the frame a step is expressed in and the side a stepping limb keeps
    // (Pratt et al., M2V2, Section VII-C), not the trunk's, which turns with a
    // push. The authored stance faces +z; each foot's latched turn from its
    // authored rotation turns that.
      const heading: IAutoMovieVector3 = (() => {
      let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const swinging = AutoMovieEnginePhysics.physicalRecoverySwing(state);
      for (const limb of sense.limbs) {
        const anchor = state.seating?.[limb.bone]?.anchor;
        const goal: IAutoMovieRigidTransform | undefined =
          sense.targets[limb.bone];
        if (!anchor || !goal || swinging.some((step) => step.bone === limb.bone))
          continue;
        sum = AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.multiply(
              anchor.rotation,
              AutoMovieEngineQuaternion.inverse(goal.rotation),
            ),
            { x: 0, y: 0, z: 1 },
          ),
        );
      }
      if (Math.hypot(sum.x, sum.z) > 0) return { x: sum.x, y: 0, z: sum.z };
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          sense.root.body.rotation(),
          AutoMovieEngineQuaternion.inverse(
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
            ramp: AutoMovieEnginePhysicalStanceBalance.FADE,
            acceleration: peak,
            height: 0,
            landing: AutoMovieEnginePhysicalStanceBalance.FADE,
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
}
