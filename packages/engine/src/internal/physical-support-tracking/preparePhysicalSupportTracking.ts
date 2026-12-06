import type {
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalSupportTracking } from "../../physics/AutoMovieEnginePhysicalSupportTracking";
import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { preparePhysicalShapeBoundsLowest } from "../physical-bounds/preparePhysicalShapeBoundsLowest";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { ZERO } from "../vectors/vector3/ZERO";
import type { IPhysicalSupportTrackingFloorPoint } from "./IPhysicalSupportTrackingFloorPoint";
import type { IPhysicalSupportTrackingFloorShape } from "./IPhysicalSupportTrackingFloorShape";
import type { IPhysicalSupportTrackingLimb } from "./IPhysicalSupportTrackingLimb";
import type { IPhysicalSupportTrackingLowest } from "./IPhysicalSupportTrackingLowest";
import type { IPhysicalSupportTrackingTrackLimb } from "./IPhysicalSupportTrackingTrackLimb";
import { preparePhysicalTrackingForce } from "../physical-tracking/preparePhysicalTrackingForce";
import { add } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { prepareAccumulatePhysicalMotorTorques } from "../physical-joint-actuation/prepareAccumulatePhysicalMotorTorques";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { rotateVector } from "../rotation/quaternion";
import { subtract } from "../vectors/vector3";

/** Prepare a body's support tracking of its footfall pattern. */
export function preparePhysicalSupportTracking(
  prepared: AutoMovieEnginePhysicalSupportTracking.IPrepareInput,
): (input: AutoMovieEnginePhysicalSupportTracking.IInput) => void {
  const { body, segments, floor, tolerance } = prepared;
  const policy: IAutoMoviePhysicalSimulationInput.IBody["supportTracking"] =
    body.supportTracking;
  if (!policy) return (): void => {};
  const forceOf: ReturnType<
    typeof AutoMovieEnginePhysicalTracking.prepareForce
  > = preparePhysicalTrackingForce(prepared.dt);
  const ceiling: number = floor + tolerance;
  const limbs: readonly IPhysicalSupportTrackingTrackLimb[] = policy.pattern.limbs.map(
    (limb: IPhysicalSupportTrackingLimb): IPhysicalSupportTrackingTrackLimb => ({
      limb,
      index: physicalSegmentIndex(body.profile, limb.bone),
      localPoint: limb.localPoint,
      matchesFloor: prepareMatchesFloor(limb),
      point: preparePhysicalSupportPoint(
        limb.localPoint,
      ),
      accumulate: prepareAccumulatePhysicalMotorTorques(
        {
          profile: body.profile,
          chain: limb.chain,
          carrier: limb.bone,
        },
      ),
    }),
  );
  return (
    input: AutoMovieEnginePhysicalSupportTracking.IInput,
  ): void => {
    for (const { limb, index, localPoint, matchesFloor, point, accumulate } of limbs) {
      const strength: number =
      input.target.strength *
      (input.target.supportStrength &&
      Object.hasOwn(input.target.supportStrength, limb.bone)
        ? input.target.supportStrength[limb.bone]!
        : 0);
      if (
      strength === 0 ||
      (input.recoveryBones?.includes(limb.bone) ?? false) ||
      (input.dynamic && !input.dynamic.includes(limb.bone))
    )
      continue;
      const rigid: AutoMovieEngineXpbdBody =
      segments[index]!;
      const actual: IAutoMovieVector3 = point({
        position: rigid.translation(),
        rotation: rigid.rotation(),
      });
      const goal: IAutoMovieSamplePhysicalTarget.IResult =
      input.goals[limb.bone]!;
      const { pose } = goal;
      const position: IAutoMovieVector3 = pose.position;
      const offset: IAutoMovieVector3 = rotateVector(
        pose.rotation,
        localPoint ?? ZERO,
      );
      const desired: IAutoMovieVector3 = localPoint
        ? add(position, offset)
        : { ...position };
      const velocity: IAutoMovieVector3 = add(
        goal.velocity,
        cross(goal.angularVelocity, offset),
      );
    // A stationary support planted on the floor belongs to the balance under
    // internal actuation, touching this step or lifted a moment by a tipping
    // body: an endpoint spring on it would push it into the floor and pull it
    // back to its old world place, holding the body by its feet. The leg's
    // joints return a lifted one; only a moving or off-floor goal is tracked.
      if (
      input.actuation &&
      (input.constrained?.includes(limb.bone) || !!body.balance) &&
      !input.target.unavailableSupports?.includes(limb.bone) &&
      length(velocity) <=
        64 *
          Number.EPSILON *
          Math.max(1, length(desired) / prepared.dt) &&
      matchesFloor(input.goals)
    )
      continue;

    // The same stable finite-step force law as recovery is evaluated at the
    // actual endpoint. Its effective isolated mass keeps small carriers stable;
    // the articulation propagates the bounded force through the complete body.
      const force: IAutoMovieVector3 = forceOf(
        subtract(desired, actual),
        subtract(
          rigid.velocityAtPoint(actual),
          velocity,
        ),
        rigid.mass(),
        policy.stiffness * strength,
        policy.damping * strength,
        policy.maximumForce * strength,
      );
      if (input.actuation) {
        const torques = accumulate({
          segments,
          point: actual,
          force,
          torque: { x: 0, y: 0, z: 0 },
          reverse: false,
          torques: input.actuation,
        });
        for (const [index, torque] of torques.entries())
        if (input.actuation[index] !== torque) input.actuation[index] = torque;
      } else rigid.addForceAtPoint(force, actual);
    }
  };

  /**
   * Prepare whether a limb's declared surface at the goals meets the floor.
   *
   * A stationary task may yield to stance only while this holds. Explicit
   * witnesses must all share the plane; otherwise the declared patch's
   * lowest convex point owns contact.
   */
  function prepareMatchesFloor(
    limb: IPhysicalSupportTrackingLimb,
  ): (
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ) => boolean {
    const carriers: readonly string[] = limb.contacts ?? [limb.bone];
    const parts: IAutoMoviePhysicalSegment[] = body.profile.segments.filter(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        carriers.includes(segment.bone),
    );
    if (limb.floorPoints?.length) {
      const points: readonly IPhysicalSupportTrackingFloorPoint[] = limb.floorPoints.map(
        (
          point: NonNullable<IPhysicalSupportTrackingLimb["floorPoints"]>[number],
        ): IPhysicalSupportTrackingFloorPoint => ({
          bone: point.bone,
          point: preparePhysicalSupportPoint(point.localPoint),
          minimum: -Math.max(
            0,
            ...(
              parts.find(
                (segment: IAutoMoviePhysicalSegment): boolean =>
                  segment.bone === point.bone,
              )?.shapes ?? []
            ).map(compressionOf),
          ) - tolerance,
        }),
      );
      return (
        goals: Readonly<
          Record<string, IAutoMovieSamplePhysicalTarget.IResult>
        >,
      ): boolean =>
        points.every(({ bone, point, minimum }: IPhysicalSupportTrackingFloorPoint): boolean => {
          const clearance: number = point(goals[bone]!.pose).y - floor;
          return (clearance <= tolerance && clearance >= minimum);
        });
    }
    const shapes: readonly IPhysicalSupportTrackingFloorShape[] = parts.flatMap(
      (segment: IAutoMoviePhysicalSegment): IPhysicalSupportTrackingFloorShape[] =>
        segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IPhysicalSupportTrackingFloorShape => ({
            bone: segment.bone,
            lowest: preparePhysicalShapeBoundsLowest(
              shape,
            ),
            compression: compressionOf(shape),
          }),
        ),
    );
    return (
      goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    ): boolean => {
      const lowest: IPhysicalSupportTrackingLowest = shapes
        .map(
          ({ bone, lowest, compression }: IPhysicalSupportTrackingFloorShape): IPhysicalSupportTrackingLowest => ({
            height: lowest(goals[bone]!.pose),
            compression,
          }),
        )
        .reduce(
          (minimum: IPhysicalSupportTrackingLowest, candidate: IPhysicalSupportTrackingLowest): IPhysicalSupportTrackingLowest =>
            candidate.height < minimum.height ? candidate : minimum,
          { height: Infinity, compression: 0 },
        );
      return (
        lowest.height <= ceiling &&
        lowest.height >= floor - lowest.compression - tolerance
      );
    };
  }

  /** Read a shape material's maximum compression in metres; 0 if rigid. */
  function compressionOf(shape: IAutoMoviePhysicalShape): number {
    return (
      body.profile.materials.find(
        (material: IAutoMoviePhysicalMaterial): boolean =>
          material.id === shape.material,
      )!.maximumCompression ?? 0
    );
  }
}
