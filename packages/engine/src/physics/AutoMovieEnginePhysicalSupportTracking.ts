import type {
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import {
  AutoMovieEnginePhysicalTracking,
} from "./AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "./internal/physicalSegmentIndex";
import {
  physicalShapeBoundsImplementation,
} from "./internal/physicalShapeBoundsImplementation";

/**
 * The input {@link AutoMovieEnginePhysicalSupportTracking.track} reads for one
 * body and one substep. Each optional member widens the default: without a
 * recovery bone every limb may get force, without an actuation map forces act
 * on the carriers, without constrained limbs no stance yields and without a
 * dynamic set every bone may get an endpoint force.
 */
export namespace AutoMovieEnginePhysicalSupportTracking {
  /**
   * Prepare a body's support tracking, which pulls each enabled support endpoint
   * toward its interpolated world goal with a bounded force, leaving the rest of
   * the body's motion to the solver.
   *
   * A limb's strength is the target's strength times its declared support
   * strength; a limb with none, the limb an active recovery swing owns, or a
   * limb on an authored segment gets no force. The force is the stable
   * finite-step PD law of `AutoMovieEnginePhysicalTracking.prepareForce` on the
   * endpoint's world error and its velocity error against the goal point's
   * velocity (`v + w x r`), with the carrier's mass and the policy's stiffness,
   * damping and maximum force scaled by the strength, in newtons. Under
   * internal actuation the force becomes joint torques through
   * `accumulatePhysicalMotorTorques`, and a stationary goal on a patch that a
   * real floor constraint already holds yields to that constraint while its
   * goal geometry stays floor-compatible (within the contact tolerance above
   * the floor and no deeper than the material compresses); otherwise it acts on
   * the carrier at the endpoint. An endpoint whose world position overflows
   * throws instead of reaching the solver.
   *
   * @param prepared The body, its segment bodies, the substep and the floor.
   * @returns The tracking by a substep's target, goals and actuation context.
   */
  export function prepareTrack(
    prepared: AutoMovieEnginePhysicalSupportTracking.IPrepareInput,
  ): (input: AutoMovieEnginePhysicalSupportTracking.IInput) => void {
    const { body, segments, floor, tolerance } = prepared;
    const policy: IAutoMoviePhysicalSimulationInput.IBody["supportTracking"] =
      body.supportTracking;
    if (!policy) return (): void => {};
    const forceOf: ReturnType<
      typeof AutoMovieEnginePhysicalTracking.prepareForce
    > = AutoMovieEnginePhysicalTracking.prepareForce(prepared.dt);
    const ceiling: number = floor + tolerance;
    const limbs: readonly ITrackLimb[] = policy.pattern.limbs.map(
      (limb: ILimb): ITrackLimb => ({
        limb,
        index: physicalSegmentIndex(body.profile, limb.bone),
        localPoint: limb.localPoint,
        matchesFloor: prepareMatchesFloor(limb),
        point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
        accumulate: AutoMovieEnginePhysics.prepareAccumulatePhysicalMotorTorques(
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
        const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          pose.rotation,
          localPoint ?? ZERO,
        );
        const desired: IAutoMovieVector3 = localPoint
          ? AutoMovieEngineVector3.add(position, offset)
          : { ...position };
        const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          goal.velocity,
          AutoMovieEngineVector3.cross(goal.angularVelocity, offset),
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
        AutoMovieEngineVector3.length(velocity) <=
          64 *
            Number.EPSILON *
            Math.max(1, AutoMovieEngineVector3.length(desired) / prepared.dt) &&
        matchesFloor(input.goals)
      )
        continue;

      // The same stable finite-step force law as recovery is evaluated at the
      // actual endpoint. Its effective isolated mass keeps small carriers stable;
      // the articulation propagates the bounded force through the complete body.
        const force: IAutoMovieVector3 = forceOf(
          AutoMovieEngineVector3.subtract(desired, actual),
          AutoMovieEngineVector3.subtract(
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

    /*
     * Prepare a limb's declared surface geometry, read at the goals: a
     * stationary task may yield to stance only while it remains
     * floor-compatible. Explicit witnesses all share the plane; otherwise the
     * declared patch's lowest convex point owns contact.
     */
    function prepareMatchesFloor(
      limb: ILimb,
    ): (
      goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    ) => boolean {
      const carriers: readonly string[] = limb.contacts ?? [limb.bone];
      const parts: IAutoMoviePhysicalSegment[] = body.profile.segments.filter(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          carriers.includes(segment.bone),
      );
      if (limb.floorPoints?.length) {
        const points: readonly IFloorPoint[] = limb.floorPoints.map(
          (
            point: NonNullable<ILimb["floorPoints"]>[number],
          ): IFloorPoint => ({
            bone: point.bone,
            point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(point.localPoint),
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
          points.every(({ bone, point, minimum }: IFloorPoint): boolean => {
            const clearance: number = point(goals[bone]!.pose).y - floor;
            return (clearance <= tolerance && clearance >= minimum);
          });
      }
      const shapes: readonly IFloorShape[] = parts.flatMap(
        (segment: IAutoMoviePhysicalSegment): IFloorShape[] =>
          segment.shapes.map(
            (shape: IAutoMoviePhysicalShape): IFloorShape => ({
              bone: segment.bone,
              lowest: physicalShapeBoundsImplementation.preparePhysicalShapeBoundsLowest(
                shape,
              ),
              compression: compressionOf(shape),
            }),
          ),
      );
      return (
        goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
      ): boolean => {
        const lowest: ILowest = shapes
          .map(
            ({ bone, lowest, compression }: IFloorShape): ILowest => ({
              height: lowest(goals[bone]!.pose),
              compression,
            }),
          )
          .reduce(
            (minimum: ILowest, candidate: ILowest): ILowest =>
              candidate.height < minimum.height ? candidate : minimum,
            { height: Infinity, compression: 0 },
          );
        return (
          lowest.height <= ceiling &&
          lowest.height >= floor - lowest.compression - tolerance
        );
      };
    }

    /*
     * A shape's material's maximum compression, metres; zero for a rigid
     * material.
     */
    function compressionOf(shape: IAutoMoviePhysicalShape): number {
      return (
        body.profile.materials.find(
          (material: IAutoMoviePhysicalMaterial): boolean =>
            material.id === shape.material,
        )!.maximumCompression ?? 0
      );
    }
  }

  /** What every support-tracking substep of a body shares. */
  export interface IPrepareInput {
    /** The body: its profile and support-tracking policy. */
    body: IAutoMoviePhysicalSimulationInput.IBody;

    /** The body's segment bodies, in profile segment order. */
    segments: readonly AutoMovieEngineXpbdBody[];

    /** The solver substep, seconds. */
    dt: number;

    /** Declared horizontal floor height, metres. */
    floor: number;

    /** Admitted contact tolerance, metres. */
    tolerance: number;
  }

  /** What one support-tracking substep needs. */
  export interface IInput {
    /**
     * The current admitted target: strength, support strengths and unavailable
     * supports.
     */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Interpolated world goals by bone, including accepted recovery offsets. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;

    /**
     * The limbs an active recovery swing drives itself, a diagonal pair's both;
     * they get no force here.
     */
    recoveryBones?: readonly string[];

    /**
     * Joint torques by joint, N m, that internal actuation accumulates into;
     * absent, forces act on the carriers directly.
     */
    actuation?: (IAutoMovieVector3 | undefined)[];

    /** Limbs a real floor constraint holds this substep. */
    constrained?: readonly string[];

    /**
     * Bones the solver owns; an authored segment gets no endpoint force.
     * Absent, every bone may.
     */
    dynamic?: readonly string[];
  }
}

/*
 * One limb of the pattern, its endpoint's place in the profile and whether its
 * surface at the goals is floor-compatible.
 */
interface ITrackLimb {
  limb: ILimb;
  index: number;
  localPoint: IAutoMovieVector3 | undefined;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  accumulate: ReturnType<typeof AutoMovieEnginePhysics.prepareAccumulatePhysicalMotorTorques>;
  matchesFloor: (
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ) => boolean;
}

/*
 * One declared floor witness and its minimum permitted clearance, metres.
 */
interface IFloorPoint {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  minimum: number;
}

/*
 * One shape of a limb's patch, its segment and how deep it may compress, metres.
 */
interface IFloorShape {
  bone: string;
  lowest: (pose: IAutoMovieRigidTransform) => number;
  compression: number;
}

/*
 * A support limb of a body's support-tracking pattern.
 */
type ILimb = NonNullable<
  IAutoMoviePhysicalSimulationInput.IBody["supportTracking"]
>["pattern"]["limbs"][number];

/*
 * The lowest point of a patch's goal geometry and how deep its material may
 * compress.
 */
interface ILowest {
  /*
   * World height of the lowest convex point, metres.
   */
  height: number;

  /*
   * The material's maximum compression, metres; zero for a rigid one.
   */
  compression: number;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
