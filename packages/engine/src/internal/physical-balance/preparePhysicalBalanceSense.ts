import type { IAutoMovieCollectPhysicalSupports, IAutoMoviePhysicalRecoveryState, IAutoMoviePhysicalSegment, IAutoMoviePhysicalShape, IAutoMoviePhysicalSupportPatch, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalStanceSeat } from "../../physics/AutoMovieEnginePhysicalStanceSeat";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { rotateVector } from "../rotation/quaternion";
import { add, scale, subtract } from "../vectors/vector3";
import { collectPhysicalSupportColliders } from "./collectPhysicalSupportColliders";
import { preparePhysicalSupportFootprint } from "./preparePhysicalSupportFootprint";
import { preparePhysicalSupportGrounded } from "./preparePhysicalSupportGrounded";
import { readNativePhysicalSupportPose } from "./readNativePhysicalSupportPose";
import { readPhysicalColliderCorners } from "./readPhysicalColliderCorners";
import { PHYSICAL_STANCE_BALANCE_LIFT } from "../physical-stance/PHYSICAL_STANCE_BALANCE_LIFT";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { preparePhysicalSwingReferenceHang } from "../physical-span/preparePhysicalSwingReferenceHang";
import type { IPhysicalBalanceSenseLimb } from "./IPhysicalBalanceSenseLimb";

export function preparePhysicalBalanceSense(
  fixed: Pick<
    AutoMovieEnginePhysicalBalanceTypes.ISenseInput,
    "profile" | "segments" | "policy" | "dt" | "gravity" | "floor"
  >,
): AutoMovieEnginePhysicalBalance.IPreparedSense {
  /*
   * What the balance controller reads of one body this substep, shared by its
   * phases (`advancePhysicalBalance`): the segments' actual state, the supports'
   * measured loads, the authored placements and the policy's limbs. Every reading
   * is a function of the input alone; nothing here writes a body or the
   * recovery's state, and a reading that depends on the state takes the part of
   * it that it reads as an argument.
   * @param fixed The body's profile, segments and policy, the substep,
   * gravity's magnitude and the floor's height.
   * @returns The limbs, their masses and the reader of the readings: the mass
   * centre's position and velocity found now, the rest computed when asked for.
   */
  const { profile, segments, dt, floor } = fixed;
  const limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[] =
    fixed.policy.pattern.limbs;
  const shares: number[] = profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): number =>
      segment.mass / profile.mass,
  );
  const weight: number = profile.mass * fixed.gravity;
  const native: AutoMovieEnginePhysicalBalanceTypes.PoseLookup =
    readNativePhysicalSupportPose(profile, segments);
  const carried: IPhysicalBalanceSenseLimb[] = limbs.map(
    (limb: AutoMovieEnginePhysicalBalanceTypes.ILimb): IPhysicalBalanceSenseLimb => {
      const { bone } = limb;
      const index: number = physicalSegmentIndex(profile, bone);
      const segment: IAutoMoviePhysicalSegment | undefined =
        profile.segments[index];
      const carriers: readonly string[] = limb.contacts ?? [bone];
      return {
        bone,
        carriers,
        rigid: segments[index],
        endpoint: preparePhysicalSupportPoint(
          limb.localPoint,
        ),
        footprint: preparePhysicalSupportFootprint(profile, limb, floor),
        grounded: preparePhysicalSupportGrounded(
          profile,
          limb,
          floor,
        ),
        vertices: (segment
          ? collectPhysicalSupportColliders(segment)
          : []
        )
          .flatMap(
            (shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] =>
              readPhysicalColliderCorners(shape) ?? [],
          )
          .map((vertex: IAutoMovieVector3) =>
            preparePhysicalSupportPoint(vertex),
          ),
        hang: preparePhysicalSwingReferenceHang({
          profile,
          carriers,
        }),
        mass: [...limb.chain, ...(limb.contacts ?? [])]
          .filter((bone, index, list) => list.indexOf(bone) === index)
          .reduce(
            (sum: number, bone: string): number =>
              sum +
              (profile.segments.find(
                (candidate: IAutoMoviePhysicalSegment): boolean =>
                  candidate.bone === bone,
              )?.mass ?? 0),
            0,
          ),
      };
    },
  );

  // The root segment: the one no joint has as its child.
  const rootAt: number = profile.segments.findIndex(
    (segment: IAutoMoviePhysicalSegment): boolean =>
      !profile.joints.some((joint) => joint.child === segment.bone),
  );
  const root: AutoMovieEnginePhysicalBalanceTypes.ISenseRoot = {
    segment: profile.segments[rootAt]!,
    body: segments[rootAt]!,
  };
  function actual(limb: number): IAutoMovieVector3 {
    const { rigid, endpoint } = carried[limb]!;
    return endpoint({
      position: rigid!.translation(),
      rotation: rigid!.rotation(),
    });
  }
  function legMass(limb: number): number {
    return carried[limb]!.mass;
  }
  function latch(
    limb: number,
  ): NonNullable<AutoMovieEnginePhysicalStanceSeat.ISeat["anchor"]> {
    return {
      point: actual(limb),
      rotation: { ...carried[limb]!.rigid!.rotation() },
    };
  }
  function grounded(limb: number): boolean {
    return carried[limb]!.grounded(native);
  }
  function read(
    input: AutoMovieEnginePhysicalBalance.ISenseMoment,
  ): AutoMovieEnginePhysicalBalanceTypes.ISense {
    const { targets } = input;
    let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [index, segment] of profile.segments.entries()) {
      const rigid: AutoMovieEngineXpbdBody = segments[index]!;
      const point: IAutoMovieVector3 = add(
        rigid.translation(),
        rotateVector(
          rigid.rotation(),
          segment.centerOfMass,
        ),
      );
      const share: number = shares[index]!;
      center = add(
      center,
      scale(point, share),
    );
      velocity = add(
      velocity,
      scale(
        rigid.velocityAtPoint(point),
        share,
      ),
    );
    }

  // Each limb's support this substep, if it has one.
    const supports: (IAutoMovieCollectPhysicalSupports.ISupport | undefined)[] =
    carried.map(({ bone }: IPhysicalBalanceSenseLimb) =>
      input.supports.find(
        (support: IAutoMovieCollectPhysicalSupports.ISupport): boolean =>
          support.bone === bone,
      ),
    );
    function authored(limb: number): IAutoMovieVector3 {
      const { bone, endpoint } = carried[limb]!;
      return endpoint(targets[bone]!);
    }
    function footprint(
    limb: number,
    state: Readonly<
      Pick<IAutoMoviePhysicalRecoveryState, "seating" | "offsets">
    >,
    at?: IAutoMovieVector3,
  ): IAutoMoviePhysicalSupportPatch {
    // A seated foot bears with its outline where it is planted: its authored
    // pose moved by its landed offset. An unseated one bears on its face at
    // its present pose, the edge it rolled onto (`AutoMovieEnginePhysicalStanceBalance
  // .support`).
      const { bone, footprint: outline } = carried[limb]!;
      const seat =
      state.seating !== undefined && Object.hasOwn(state.seating, bone)
        ? state.seating[bone]
        : undefined;
      const offset: IAutoMovieVector3 =
      at !== undefined
        ? subtract(at, authored(limb))
        : (state.offsets[bone] ?? { x: 0, y: 0, z: 0 });
      const points: IAutoMovieVector3[] = outline(
      at !== undefined || (seat && (seat.flat ?? 1) > 0)
        ? (carrier: string): IAutoMovieRigidTransform | undefined => {
            const pose: IAutoMovieRigidTransform | undefined =
              targets[carrier];
            return pose === undefined
              ? undefined
              : {
                  position: add(pose.position, {
                    x: offset.x,
                    y: 0,
                    z: offset.z,
                  }),
                  rotation: pose.rotation,
                };
          }
        : native,
    );
      if (points.length === 0) {
        const standing: IAutoMovieVector3 = actual(limb);
        points.push({ x: standing.x, y: floor, z: standing.z });
      }
      return {
      bone,
      points,
      position: scale(
        points.reduce(
          (
            sum: IAutoMovieVector3,
            point: IAutoMovieVector3,
          ): IAutoMovieVector3 => add(sum, point),
          { x: 0, y: 0, z: 0 },
        ),
        1 / points.length,
      ),
    };
    }

    return {
    ...fixed,
    ...input,
    limbs,
    center,
    velocity,
    weight,
    root,
    load: (limb: number): number => (supports[limb]?.impulse ?? 0) / dt,
    touching: (limb: number): boolean =>
      (supports[limb]?.samples.length ?? 0) > 0,
    grounded,
    spread: (limb: number): number => {
      const { bone, rigid, vertices } = carried[limb]!;
      const goal: IAutoMovieRigidTransform | undefined = targets[bone];
      if (!goal || !rigid) return 0;
      if (vertices.length === 0) return 0;
      const planted: number[] = vertices.map(
        (vertex): number => vertex(goal).y,
      );
      const lowest: number = Math.min(...planted);
      const pose: IAutoMovieRigidTransform = {
        position: rigid.translation(),
        rotation: rigid.rotation(),
      };
      const heights: number[] = vertices
        .filter(
          (_, index: number): boolean =>
            planted[index]! <=
            lowest + PHYSICAL_STANCE_BALANCE_LIFT,
        )
        .map((vertex): number => vertex(pose).y);
      return Math.max(...heights) - Math.min(...heights);
    },
    authored,
    actual,
    latch,
    legMass,
    hang: (limb: number): number => {
      const { carriers, hang } = carried[limb]!;
      const at: IAutoMovieVector3 = actual(limb);
      const rest: IAutoMovieVector3 = authored(limb);
      const shift: IAutoMovieVector3 = subtract(
        at,
        rest,
      );
      return hang({
        planned: (place: number): IAutoMovieRigidTransform | undefined => {
          const goal: IAutoMovieRigidTransform | undefined =
            targets[carriers[place]!];
          return goal
            ? {
                position: add(goal.position, shift),
                rotation: goal.rotation,
              }
            : undefined;
        },
        endpoint: at,
        planted: (place: number): IAutoMovieRigidTransform | undefined =>
          targets[carriers[place]!],
        rest,
      });
    },
    footprint,
    inset: (
      limb: number,
      offsets: IAutoMoviePhysicalRecoveryState["offsets"],
    ): IAutoMovieVector3 => {
      const endpoint: IAutoMovieVector3 = add(
        authored(limb),
        offsets[carried[limb]!.bone] ?? { x: 0, y: 0, z: 0 },
      );
      const patch: IAutoMoviePhysicalSupportPatch = footprint(
        limb,
        { offsets },
        endpoint,
      );
      return {
        x: patch.position.x - endpoint.x,
        y: 0,
        z: patch.position.z - endpoint.z,
      };
    },
  };
  }
  return { limbs, legMass, read };
}
