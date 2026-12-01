import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalSwingReference } from "./AutoMovieEnginePhysicalSwingReference";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";

/** The span's play and the leg fit's budget. */
export namespace AutoMovieEnginePhysicalSpanPose {
  /**
   * Prepare a body for its pose from its disturbance response at a time
   * (`preparePhysicalDisturbanceSpan`): every segment off the legs at its
   * authored pose carried by the response's centre of mass less the authored
   * one, horizontally, and each leg reaching its foot's place on the response
   * from the carried pelvis by the leg's analytical inverse kinematics
   * (`AutoMovieEnginePhysicalSwingReference.pose`), the foot at its authored
   * attitude.
   *
   * @param body The body whose disturbance response is sampled.
   * @returns A reader of every segment's goal from the sampled authored goals
   *   keyed by bone and the current disturbance response sample.
   */
  export function preparePose(
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): (
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    sample: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample,
  ) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
    const center: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalAuthoredCenter
    > = AutoMovieEnginePhysics.preparePhysicalAuthoredCenter(body.profile);
    const joints: readonly IOrderedJoint[] = orderJoints(body.profile.joints);
    const limbs: readonly IPlacedLimb[] = prepareLimbs(body);
    return (
      goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
      sample: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample,
    ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> => {
      const authored = center(goals);
      const shift: IAutoMovieVector3 = {
        x: sample.center.x - authored.center.x,
        y: 0,
        z: sample.center.z - authored.center.z,
      };
      const rate: IAutoMovieVector3 = {
        x: sample.centerVelocity.x - authored.velocity.x,
        y: 0,
        z: sample.centerVelocity.z - authored.velocity.z,
      };
      const out: Record<string, IAutoMovieSamplePhysicalTarget.IResult> = {};
      for (const [bone, goal] of Object.entries(goals))
        out[bone] = {
          pose: {
            position: AutoMovieEngineVector3.add(goal.pose.position, shift),
            rotation: goal.pose.rotation,
          },
          velocity: AutoMovieEngineVector3.add(goal.velocity, rate),
          angularVelocity: goal.angularVelocity,
        };

      // Every segment below the root composed from its parent's pose by its
      // authored joint rotation, so each joint's anchors meet as the profile
      // places them, whatever the authored poses leave between them.
      const authoredPoses: Record<string, IAutoMovieRigidTransform> =
        posesOf(goals);
      const composed: boolean[] = [];
      for (const [at, { joint, parent }] of joints.entries()) {
        const carrying: boolean =
          parent < 0 ? goals[joint.parent] !== undefined : composed[parent]!;
        composed[at] =
          carrying &&
          authoredPoses[joint.parent] !== undefined &&
          authoredPoses[joint.child] !== undefined;
        if (!composed[at]) continue;
        const pose: IAutoMovieRigidTransform =
          AutoMovieEnginePhysicalSwingReference.compute({
            joints: [joint],
            base: out[joint.parent]!.pose,
            actual: authoredPoses,
            fit: authoredPoses,
            share: 0,
          })[joint.child]!;
        out[joint.child] = { ...out[joint.child]!, pose };
      }
      for (const { limb, joint, endpoint } of limbs) {
        const place: IAutoMovieVector3 | undefined = sample.feet[limb.bone];
        if (!place || !joint || !out[joint.parent]) continue;
        const fitted: IPoseFitted = AutoMovieEnginePhysicalSwingReference.pose({
          profile: body.profile,
          chain: limb.chain,
          base: out[joint.parent]!.pose,
          seed: posesOf(out),
          authored: authoredPoses,
          goal: {
            x: place.x,
            y: endpoint(goals[limb.bone]!.pose).y,
            z: place.z,
          },
          ...(limb.localPoint ? { localPoint: limb.localPoint } : {}),
          rotation: goals[limb.bone]!.pose.rotation,
          iterations: AutoMovieEnginePhysicalSpanPose.ITERATIONS,
          tolerance: AutoMovieEnginePhysicalSpanPose.TOLERANCE,
        });
        for (const [bone, pose] of Object.entries(fitted.targets))
          out[bone] = {
            pose,
            velocity: goals[bone]?.velocity ?? { x: 0, y: 0, z: 0 },
            angularVelocity: goals[bone]?.angularVelocity ?? {
              x: 0,
              y: 0,
              z: 0,
            },
          };
      }
      return out;
    };
  }

  /** The selection that makes every segment kinematic while a span plays. */
  export const KINEMATIC: string[] = [];

  /** The leg fit's iteration budget. */
  export const ITERATIONS: number = 16;

  /** The leg fit's tolerance, metres. */
  export const TOLERANCE: number = 1e-4;

  /**
   * Prepare a body for its disturbance response at a time while it plays: after
   * its first push and before it settles. The response is prepared once from
   * the recorded inputs and held on the binding, the simulation's state; a
   * restore, which keeps only the inputs, prepares it once again.
   *
   * @param bound The binding holding the prepared responses.
   * @param body The body.
   * @returns A reader of the body's recovery state, if any, and the substep's
   *   time, local seconds: the response's sample while it plays, from the first
   *   substep its body may be handed to authored poses (`prepareAdmissible`),
   *   else undefined.
   */
  export function preparePlay(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "bones" | "spans" | "segments">,
    body: IBody,
  ): (
    state: IAutoMoviePhysicalRecoveryState | undefined,
    t: number,
  ) =>
    | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
    | undefined {
    const at: number = bound.ids.indexOf(body.id);
    const handable: () => boolean = prepareHandable(bound, body);
    return (
      state: IAutoMoviePhysicalRecoveryState | undefined,
      t: number,
    ):
      | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
      | undefined => {
      const recorded: IAutoMoviePhysicalRecoveryState["span"] = state?.span;
      if (!recorded || t <= recorded.seconds) return undefined;
      let held = bound.spans[at];
      if (held?.input !== recorded) {
        held = {
          input: recorded,
          span: AutoMovieEnginePhysicalBalance.prepareDisturbanceSpan(recorded),
        };
        bound.spans[at] = held;
      }
      if (t >= held.span.until) return undefined;
      if (!held.started) {
        if (!handable()) return undefined;
        held.started = true;
      }
      return held.span.sample(t);
    };
  }

  /**
   * Prepare a body's joints for whether its actual poses may be handed to
   * authored ones: every joint's two anchors within the handoff's linear error
   * of each other, the envelope an ownership return starts inside
   * (`prepareAssertPhysicalReturnPath`). A joint with a missing pose is not
   * judged.
   *
   * @param joints The body's joints, each judged by its two anchors.
   * @param bones The bones, in the order their poses are read in.
   * @param limit The handoff's linear error, metres.
   * @returns A reader of whether every judged joint is inside the envelope, from
   *   the actual pose of each bone, world.
   */
  export function prepareAdmissible(
    joints: readonly IAutoMoviePhysicalJoint[],
    bones: readonly string[],
    limit: number,
  ): (poses: readonly (IAutoMovieRigidTransform | undefined)[]) => boolean {
    const anchors: readonly IJointAnchors[] = joints.map(
      (joint: IAutoMoviePhysicalJoint): IJointAnchors => ({
        parent: bones.indexOf(joint.parent),
        child: bones.indexOf(joint.child),
        parentAnchor: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          joint.parentFrame.position,
        ),
        childAnchor: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          joint.childFrame.position,
        ),
      }),
    );
    return (
      poses: readonly (IAutoMovieRigidTransform | undefined)[],
    ): boolean =>
      anchors.every((joint: IJointAnchors): boolean => {
        const parent: IAutoMovieRigidTransform | undefined =
          poses[joint.parent];
        const child: IAutoMovieRigidTransform | undefined = poses[joint.child];
        if (!parent || !child) return true;
        return (
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              joint.parentAnchor(parent),
              joint.childAnchor(child),
            ),
          ) <= limit
        );
      });
  }

  /** What `preparePlay` reads of a body: its id, joints and handoff limits. */
  export interface IBody extends Pick<
    IAutoMoviePhysicalSimulationInput.IBody,
    "id" | "handoffLimits"
  > {
    /** The body's profile joints. */
    profile: Pick<IAutoMoviePhysicalSimulationInput.IBody["profile"], "joints">;
  }

  /**
   * Prepare a body for its disturbance response handed back on the first substep
   * after it settles: the recovery state adopts where the response left the body, its
   * centre of mass's shift from the authored one as the root's offset and each
   * foot's place less its authored endpoint as that foot's offset, the walking
   * state's plan, swing and seating cleared so the balance controller starts
   * from the body as it stands.
   *
   * @param bound The binding holding the prepared responses.
   * @param body The body.
   * @returns A reader of the body's recovery state, the simulation's, written in
   *   place, the authored goals now and the substep's time, local seconds.
   */
  export function prepareHand(
    bound: IAutoMovieEnginePhysicalBinding,
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): (
    state: IAutoMoviePhysicalRecoveryState | undefined,
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    t: number,
  ) => void {
    const at: number = bound.ids.indexOf(body.id);
    const center: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalAuthoredCenter
    > = AutoMovieEnginePhysics.preparePhysicalAuthoredCenter(body.profile);
    const limbs: readonly IPlacedLimb[] = prepareLimbs(body);
    return (
      state: IAutoMoviePhysicalRecoveryState | undefined,
      goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
      t: number,
    ): void => {
      const held = bound.spans[at];
      if (!state?.span || !held || held.input !== state.span || held.handed)
        return;
      if (t < held.span.until) return;
      held.handed = true;
      const last: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample =
        held.span.sample(held.span.until);
      const authored = center(goals);
      state.rootOffset = {
        x: last.center.x - authored.center.x,
        y: 0,
        z: last.center.z - authored.center.z,
      };
      const offsets: Record<string, IAutoMovieVector3> = { ...state.offsets };
      for (const { limb, endpoint } of limbs) {
        const place: IAutoMovieVector3 | undefined = last.feet[limb.bone];
        const goal: IAutoMovieSamplePhysicalTarget.IResult | undefined =
          goals[limb.bone];
        if (!place || !goal) continue;
        const now: IAutoMovieVector3 = endpoint(goal.pose);
        offsets[limb.bone] = { x: place.x - now.x, y: 0, z: place.z - now.z };
      }
      state.offsets = offsets;
      state.desired = undefined;
      state.swing = undefined;
      state.seating = undefined;
      state.icp = undefined;
      state.revision = (state.revision ?? 0) + 1;
    };
  }

  /*
   * Prepare the body's actual poses to be judged by `prepareAdmissible`.
   */
  function prepareHandable(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "bones" | "segments">,
    body: IBody,
  ): () => boolean {
    const at: number = bound.ids.indexOf(body.id);
    const segments: readonly AutoMovieEngineXpbdBody[] | undefined =
      bound.segments?.[at];
    const limit: number | undefined = body.handoffLimits?.maximumLinearError;
    if (!segments || limit === undefined) return (): boolean => true;
    const admissible: (
      poses: readonly (IAutoMovieRigidTransform | undefined)[],
    ) => boolean = prepareAdmissible(
      body.profile.joints,
      bound.bones[at]!,
      limit,
    );
    return (): boolean =>
      admissible(
        segments.map(
          (rigid: AutoMovieEngineXpbdBody): IAutoMovieRigidTransform => ({
            position: rigid.translation(),
            rotation: rigid.rotation(),
          }),
        ),
      );
  }

  /*
   * A joint with its two anchors and the places of its two bones' poses.
   */
  interface IJointAnchors {
    parent: number;
    child: number;
    parentAnchor: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    childAnchor: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }

  /*
   * A joint with the place, among the ordered joints, of the one that carries
   * its parent; -1 where none does.
   */
  interface IOrderedJoint {
    joint: IAutoMoviePhysicalJoint;
    parent: number;
  }

  /*
   * A profile's joints, each after the one that carries its parent.
   */
  function orderJoints(
    joints: readonly IAutoMoviePhysicalJoint[],
  ): readonly IOrderedJoint[] {
    const children: readonly string[] = joints.map(
      (joint: IAutoMoviePhysicalJoint): string => joint.child,
    );
    const ordered: IOrderedJoint[] = [];

    // The place each joint was given, by its own index.
    const places: number[] = joints.map((): number => -1);
    for (let pass: number = 0; pass < joints.length; ++pass)
      for (const [index, joint] of joints.entries()) {
        const carrier: number = children.indexOf(joint.parent);
        const listed: boolean = places[children.indexOf(joint.child)]! >= 0;
        if (listed || (carrier >= 0 && places[carrier]! < 0)) continue;
        places[index] = ordered.length;
        ordered.push({
          joint,
          parent: carrier < 0 ? -1 : places[carrier]!,
        });
      }
    return ordered;
  }

  /*
   * A limb of the body's support pattern, with the joint its chain starts at and
   * its endpoint at a pose of its bone.
   */
  interface IPlacedLimb {
    limb: NonNullable<
      NonNullable<
        IAutoMoviePhysicalSimulationInput.IBody["supportTracking"]
      >["pattern"]
    >["limbs"][number];
    joint: IAutoMoviePhysicalJoint | undefined;
    endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }

  /*
   * The limbs of a body's support pattern, none without one.
   */
  function prepareLimbs(
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): readonly IPlacedLimb[] {
    const pattern = body.supportTracking?.pattern ?? body.balance?.pattern;
    return (pattern?.limbs ?? []).map(
      (limb: IPlacedLimb["limb"]): IPlacedLimb => ({
        limb,
        joint: body.profile.joints.find(
          (candidate: IAutoMoviePhysicalJoint): boolean =>
            candidate.child === limb.chain[0],
        ),
        endpoint: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
      }),
    );
  }

  /*
   * The poses of goals by bone.
   */
  function posesOf(
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ): Record<string, IAutoMovieRigidTransform> {
    const poses: Record<string, IAutoMovieRigidTransform> = {};
    for (const [bone, goal] of Object.entries(goals)) poses[bone] = goal.pose;
    return poses;
  }

  interface IPoseFitted {
    targets: Record<string, IAutoMovieRigidTransform>;
  }
}
