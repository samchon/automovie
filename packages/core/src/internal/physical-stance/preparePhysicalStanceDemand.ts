import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalLegCapacity } from "../../physics/constraint/AutoMovieCorePhysicalLegCapacity";
import type { AutoMovieCorePhysicalBipedPressure } from "../../physics/contact/AutoMovieCorePhysicalBipedPressure";
import type { AutoMovieCorePhysicalStancePressure } from "../../physics/contact/AutoMovieCorePhysicalStancePressure";
import type { AutoMovieCorePhysicalStanceSupport } from "../../physics/contact/AutoMovieCorePhysicalStanceSupport";
import type { AutoMovieCorePhysicalStanceDemand } from "../../physics/dynamics/AutoMovieCorePhysicalStanceDemand";
import type { AutoMovieCorePhysicalStanceHip } from "../../physics/dynamics/AutoMovieCorePhysicalStanceHip";
import type { AutoMovieCorePhysicalStanceAllocation } from "../../physics/solver/AutoMovieCorePhysicalStanceAllocation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { preparePhysicalBalanceNearest } from "../physical-balance/preparePhysicalBalanceNearest";
import { preparePhysicalSupportFootprint } from "../physical-balance/preparePhysicalSupportFootprint";
import { preparePhysicalBipedPressureCompute } from "../physical-biped-pressure/preparePhysicalBipedPressureCompute";
import { physicalLegCapacityIntersect } from "../physical-leg-capacity/physicalLegCapacityIntersect";
import { physicalLegCapacityRegion } from "../physical-leg-capacity/physicalLegCapacityRegion";
import { preparePhysicalLegCapacityCompute } from "../physical-leg-capacity/preparePhysicalLegCapacityCompute";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { rotateVector } from "../rotation/quaternion";
import {
  add,
  cross,
  length as lengthVector3,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IPhysicalStanceDemandBearingItem } from "./IPhysicalStanceDemandBearingItem";
import type { IPhysicalStanceDemandCarriedItem } from "./IPhysicalStanceDemandCarriedItem";
import type { IPhysicalStanceDemandOutline } from "./IPhysicalStanceDemandOutline";
import { PHYSICAL_STANCE_BALANCE_BAND } from "./PHYSICAL_STANCE_BALANCE_BAND";
import { PHYSICAL_STANCE_BALANCE_MARGIN } from "./PHYSICAL_STANCE_BALANCE_MARGIN";
import { centroidPhysicalStanceSupport } from "./centroidPhysicalStanceSupport";
import { lawPhysicalStanceAllocation } from "./lawPhysicalStanceAllocation";
import { objectivePhysicalStancePressure } from "./objectivePhysicalStancePressure";
import { preparePhysicalStanceAllocationAllocate } from "./preparePhysicalStanceAllocationAllocate";
import { preparePhysicalStanceHip } from "./preparePhysicalStanceHip";
import { preparePhysicalStanceHipRoom } from "./preparePhysicalStanceHipRoom";
import { preparePhysicalStanceSupport } from "./preparePhysicalStanceSupport";
import { preparePhysicalStanceSupportShrink } from "./preparePhysicalStanceSupportShrink";

export function preparePhysicalStanceDemand(
  prepared: AutoMovieCorePhysicalStanceDemand.IPrepareInput,
): (
  input: AutoMovieCorePhysicalStanceDemand.IInput,
) => AutoMovieCorePhysicalStanceDemand.IResult | undefined {
  const { settings, body, limbs } = prepared;
  const supportPoints = limbs.map((limb) =>
    preparePhysicalSupportPoint(limb.localPoint),
  );
  const floor: number = settings.floor;
  const footprints = limbs.map((limb) =>
    preparePhysicalSupportFootprint(body.profile, limb, floor),
  );
  const gravity: number =
    lengthVector3(settings.gravity) *
    (body.mode.kind === "exaggerated" ? body.mode.gravity : 1);
  const mass: number = body.profile.mass;
  const weight: number = mass * gravity;
  const lowest: number =
    weight * (1 - PHYSICAL_STANCE_BALANCE_BAND);
  const highest: number =
    weight * (1 + PHYSICAL_STANCE_BALANCE_BAND);

  // Each segment's share of the mass, in profile segment order.
  const shared: readonly number[] = body.profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): number => segment.mass / mass,
  );
  const shrink: (
    polygon: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] =
    preparePhysicalStanceSupportShrink(PHYSICAL_STANCE_BALANCE_MARGIN);
  const support: <T>(
    feet: readonly AutoMovieCorePhysicalStanceSupport.ISupportFeetItem<T>[],
  ) => AutoMovieCorePhysicalStanceSupport.ISupportResult<T> =
    preparePhysicalStanceSupport();
  const capacities: readonly ((
    input: AutoMovieCorePhysicalLegCapacity.IInput,
  ) => number)[] = limbs.map(
    (
      limb: IAutoMovieFootfallPattern.ILimb,
    ): ((input: AutoMovieCorePhysicalLegCapacity.IInput) => number) =>
      preparePhysicalLegCapacityCompute({
        profile: body.profile,
        chain: limb.chain,
      }),
  );
  const hipRoom: ReturnType<
    typeof preparePhysicalStanceHipRoom
  > = preparePhysicalStanceHipRoom({
    profile: body.profile,
    stance: limbs,
  });
  const hip: ReturnType<typeof preparePhysicalStanceHip> =
    preparePhysicalStanceHip({
      profile: body.profile,
      stance: limbs,
      limbs:
        (body.supportTracking?.pattern ?? body.balance?.pattern)?.limbs ??
        limbs,
    });
  const biped: (
    input: AutoMovieCorePhysicalBipedPressure.IInput,
  ) => AutoMovieCorePhysicalBipedPressure.IResult =
    preparePhysicalBipedPressureCompute({
      dt: prepared.dt,
      floor,
    });
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  const allocate: ReturnType<
    typeof preparePhysicalStanceAllocationAllocate
  > = preparePhysicalStanceAllocationAllocate();
  return (
    input: AutoMovieCorePhysicalStanceDemand.IInput,
  ): AutoMovieCorePhysicalStanceDemand.IResult | undefined => {
    const { segments } = input;
    const height: number = input.center.y - floor;
    if (height <= 0 || input.strength <= 0) return undefined;
    const omega: number = input.omega ?? Math.sqrt(gravity / height);

  // Without gravity there is no pendulum to balance: the root's task is the
  // mass centre's servo (`physicalRootDemand`).
    if (omega <= 0) return undefined;
    const outlines: IPhysicalStanceDemandOutline[] = input.stance
    .map(
      (
        foot: AutoMovieCorePhysicalStanceDemand.IInputFoot,
      ): IPhysicalStanceDemandOutline => ({
        foot,
        outline: hullOf(
          footprints[foot.limb]!((bone) => input.planted[bone]),
        ),
      }),
    )
    .filter((entry: IPhysicalStanceDemandOutline): boolean => entry.outline.length > 0);
    if (!outlines.some(({ foot }) => foot.bearing > 0)) return undefined;
  // The reference lies on the planted polygon; the command on what can bear
  // now (`support`).
    const planted: IAutoMovieVector3[] = shrink(
      hullOf(
        outlines.flatMap((entry: IPhysicalStanceDemandOutline) => entry.outline),
      ),
    );
    let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [index, segment] of body.profile.segments.entries()) {
      const rigid: AutoMovieCoreXpbdBody = segments[index]!;
      const at: IAutoMovieVector3 = add(
        rigid.translation(),
        rotateVector(rigid.rotation(), segment.centerOfMass),
      );
      const share: number = shared[index]!;
      center = add(
      center,
      scale(at, share),
    );
      velocity = add(
      velocity,
      scale(rigid.velocityAtPoint(at), share),
    );
    }
  // The body's rotation counts in its capture point (`spin`).
    const capture: IAutoMovieVector3 = {
      x: center.x + velocity.x / omega + (input.spin?.x ?? 0),
      y: floor,
      z: center.z + velocity.z / omega + (input.spin?.z ?? 0),
    };
  // After a landed step the reference is the new polygon's centroid: the
  // authored stance no longer describes where the body stands, and a
  // reference left at the old one pulls it back (Pratt et al., M2V2,
  // Section VII-E1, "stop in double support").
    const reference: IAutoMovieVector3 = input.landed
      ? centroidPhysicalStanceSupport(planted, floor)
      : preparePhysicalBalanceNearest(planted)({
          x: input.center.x + input.velocity.x / omega,
          y: floor,
          z: input.center.z + input.velocity.z / omega,
        });
    const lift: number = Math.max(
    lowest,
    Math.min(
      highest,
      weight +
        mass * omega * omega * (input.center.y - center.y) -
        2 * mass * omega * (velocity.y - input.velocity.y),
    ),
  );
  // The torso's moment asks the centre of pressure to lie (tau_z, -tau_x) /
  // F_y from the pivot; the support is shared between capture, that moment
  // and convergence in that order, convergence before the moment in the
  // band past the shrunken edge (`allocate`), and the moment borne is
  // what the two points' offset carries. Its yaw is borne as asked: the
  // feet turn the body only by their friction about the vertical, which the
  // support cascade's torsional rows carry within their levers' cones
  // (`AutoMovieCoreXpbdSupportRows`).

    function allocateStance(): AutoMovieCorePhysicalStanceAllocation.IAllocateResult {
      const bearable: AutoMovieCorePhysicalStanceSupport.ISupportResult<AutoMovieCorePhysicalStanceDemand.IInputFoot> =
    support(
      outlines
        .filter(({ foot }: IPhysicalStanceDemandOutline): boolean => foot.bearing > 0)
        .map(({ foot, outline }: IPhysicalStanceDemandOutline) => ({
          limb: foot,
          outline,
          bearing: foot.bearing,
          flat: foot.flat,
          ankle: { ...foot.ankle, y: floor },
          ...(foot.edge ? { edge: foot.edge } : {}),
        })),
    );
      const bearing: IPhysicalStanceDemandBearingItem[] = bearable.feet;
  // No foot is asked for more of the weight than its leg's joints hold at
  // its present pose (`AutoMovieCorePhysicalLegCapacity`): the command's region is the
  // support cut to where every foot's share stays within its capacity.
      const limits = bearing.map(({ limb, points }) => {
        const middle: IAutoMovieVector3 = scale(
          points.reduce(
            (sum: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
              add(sum, p),
            { x: 0, y: 0, z: 0 },
          ),
          1 / Math.max(1, points.length),
        );
        const point: IAutoMovieVector3 = { ...middle, y: floor };
        return {
          limb,
          point,
          points,
          share: capacities[limb.limb]!({ segments, point }) / lift,
        };
      });
      const capacity: IAutoMovieVector3[] | undefined =
    physicalLegCapacityRegion(limits);
  // Each bearing foot's present load at its bearing points' middle: its
  // measured floor load, or its bearing share of the lift without one.
      const shares: number = bearing.reduce(
        (sum: number, { limb }): number => sum + limb.bearing,
        0,
      );
      const carried: IPhysicalStanceDemandCarriedItem[] = limits.map((
        { limb, point },
      ) => ({
    limb: limb.limb,
    point,
    force:
      limb.load ?? (lift * limb.bearing) / Math.max(1e-9, shares),
  }));
      function capped(
    outline: readonly IAutoMovieVector3[],
  ): readonly IAutoMovieVector3[] {
        if (!capacity) return outline;
        const cut: IAutoMovieVector3[] =
      physicalLegCapacityIntersect(outline, capacity);
        return cut.length >= 3 ? cut : outline;
      }
      const room: (axis: IAutoMovieVector3) => number =
    hipRoom({ segments, stance: carried });
      const strategyOf:
    | ((
        direction: IAutoMovieVector3,
      ) => AutoMovieCorePhysicalStanceHip.IHipResult | undefined)
    | undefined =
    input.intended
      ? hip({
          segments,
          stance: input.stance.map(
            (foot: AutoMovieCorePhysicalStanceDemand.IInputFoot): number => foot.limb,
          ),
          intended: input.intended,
        })
      : undefined;
      return allocate({
        capture,
        reference,
        command: lawPhysicalStanceAllocation(
          capture, reference, input.bias,
        ),
        offset: {
          x: input.torque.z / lift,
          y: 0,
          z: -input.torque.x / lift,
        },
        shrunken: capped(bearable.polygon),
        support: capped(bearable.hull),
        // The bearing feet's hips deliver the ground's moment on the body
        // with the room their feet's forces leave them (`hipRoom`): the
        // pivot's offset along d turns the body about the axis across it,
        // (d_z, 0, -d_x).
        bound: (direction: IAutoMovieVector3): number =>
          room({ x: direction.z, y: 0, z: -direction.x }) / lift,
        ...(strategyOf
          ? {
              hip: (direction: IAutoMovieVector3): number | undefined => {
                const strategy:
                  | AutoMovieCorePhysicalStanceHip.IHipResult
                  | undefined = strategyOf(direction);
                if (!strategy) return undefined;
                // Bang-bang: out while the trunk can still be stopped within
                // the angle left, back once its turn would carry it past.
                const braking: boolean =
                  strategy.rate > 0 &&
                  (strategy.rate * strategy.rate * strategy.inertia) /
                    (2 * strategy.torque) >=
                    strategy.angle;
                if (!braking && strategy.angle <= 0) return undefined;
                return ((braking ? -1 : 1) * strategy.torque) / lift;
              },
            }
          : {}),
      });
    }
    const icp: AutoMovieCorePhysicalBipedPressure.IResult | undefined =
    input.icp
      ? biped({
          state: input.icp.state,
          outlines: outlines.map(
            (entry: IPhysicalStanceDemandOutline): IAutoMovieVector3[] => entry.outline,
          ),
          ...(input.icp.desired ? { desired: input.icp.desired } : {}),
          authored: { center: input.center, velocity: input.velocity },
          center,
          velocity,
          omega,
        })
      : undefined;
    const { pressure, pivot, clamped, strategy }: AutoMovieCorePhysicalStanceAllocation.IAllocateResult =
    icp
      ? { pressure: icp.pressure, pivot: icp.pivot, clamped: !icp.converged }
      : allocateStance();
    const aimed: IAutoMovieVector3 = scale(
      {
        x: mass * omega * omega * (center.x - pivot.x),
        y: lift,
        z: mass * omega * omega * (center.z - pivot.z),
      },
      input.strength,
    );

  // The controllers' pivots are not bounded, so their force is held within
  // the body's maximum root force, as the root's other tasks hold theirs
  // (`physicalRootExternal`, `physicalCentroidalTask`).
    const most: number = body.maximumRootForce * input.strength;
    const size: number = icp ? lengthVector3(aimed) : 0;
    const force: IAutoMovieVector3 =
    icp && size > most ? scale(aimed, most / size) : aimed;
    const reaction: IAutoMovieVector3 = {
      x: -(pressure.z - pivot.z) * lift,
      y: input.torque.y,
      z: (pressure.x - pivot.x) * lift,
    };
    const torque: IAutoMovieVector3 = add(
      cross(subtract(center, input.origin), force),
      scale(reaction, input.strength),
    );
    const objective: AutoMovieCorePhysicalStanceDemand.IResult["objective"] = icp
    ? objectivePhysicalStancePressure({
        center,
        swinging: input.icp?.swinging === true,
        outlines: outlines.map(
          ({
            foot,
            outline,
          }: IPhysicalStanceDemandOutline): AutoMovieCorePhysicalStancePressure.IObjectiveInputOutline => {
            const limb: IAutoMovieFootfallPattern.ILimb = limbs[foot.limb]!;
            return {
              limb: foot.limb,
              origin: supportPoints[foot.limb]!(input.planted[limb.bone]!),
              outline,
            };
          },
        ),
        point: icp.pressure,
      })
    : undefined;
    return {
    force,
    torque,
    capture,
    reference,
    pressure,
    pivot,
    clamped,
    center,
    velocity,
    omega,
    // The hip strategy turns the trunk about the stance hips' axis across
    // its outward direction, which the stance hips release (`hip`).
    ...(strategy ? { release: { x: strategy.z, y: 0, z: -strategy.x } } : {}),
    ...(icp ? { icp: icp.state } : {}),
    ...(objective ? { objective } : {}),
  };
  };
}
