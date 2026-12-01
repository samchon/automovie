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
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";

/** The span's play and the leg fit's budget. */
export namespace AutoMovieEnginePhysicalSpanPose {
  /**
   * A body's pose from its disturbance response at a time
   * (`preparePhysicalDisturbanceSpan`): every segment off the legs at its
   * authored pose carried by the response's centre of mass less the authored
   * one, horizontally, and each leg reaching its foot's place on the response
   * from the carried pelvis by the leg's analytical inverse kinematics
   * (`AutoMovieEnginePhysicalSwingReference.pose`), the foot at its authored
   * attitude.
   *
   * @param input The body, its authored goals and the response's sample.
   * @returns Every segment's goal.
   */
  export function pose(
    input: IInput,
  ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
    const { body, goals, sample } = input;
    const authored = AutoMovieEnginePhysics.physicalAuthoredCenter(
      body.profile,
      goals,
    );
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
    function carried(
      goal: IAutoMovieSamplePhysicalTarget.IResult,
    ): IAutoMovieSamplePhysicalTarget.IResult {
      return {
        pose: {
          position: AutoMovieEngineVector3.add(goal.pose.position, shift),
          rotation: goal.pose.rotation,
        },
        velocity: AutoMovieEngineVector3.add(goal.velocity, rate),
        angularVelocity: goal.angularVelocity,
      };
    }
    const out: Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
      Object.fromEntries(
        Object.entries(goals).map(
          ([bone, goal]: [string, IAutoMovieSamplePhysicalTarget.IResult]) => [
            bone,
            carried(goal),
          ],
        ),
      );

    // Every segment below the root composed from its parent's pose by its
    // authored joint rotation, so each joint's anchors meet as the profile
    // places them, whatever the authored poses leave between them.
    const children: string[] = body.profile.joints.map(
      (joint: IAutoMoviePhysicalJoint): string => joint.child,
    );
    const posed: string[] = Object.keys(out).filter(
      (bone: string): boolean => !children.includes(bone),
    );
    const authoredPoses: Record<string, IAutoMovieRigidTransform> =
      Object.fromEntries(
        Object.entries(goals).map(
          ([bone, goal]: [string, IAutoMovieSamplePhysicalTarget.IResult]) => [
            bone,
            goal.pose,
          ],
        ),
      );
    for (
      let pass: number = 0;
      pass < body.profile.joints.length && posed.length < Object.keys(out).length;
      ++pass
    )
      for (const joint of body.profile.joints) {
        if (posed.includes(joint.child) || !posed.includes(joint.parent)) continue;
        if (!authoredPoses[joint.parent] || !authoredPoses[joint.child])
          continue;
        const pose: IAutoMovieRigidTransform =
          AutoMovieEnginePhysicalSwingReference.compute({
            joints: [joint],
            base: out[joint.parent]!.pose,
            actual: authoredPoses,
            fit: authoredPoses,
            share: 0,
          })[joint.child]!;
        out[joint.child] = { ...out[joint.child]!, pose };
        posed.push(joint.child);
      }
    const limbs = (body.supportTracking?.pattern ?? body.balance?.pattern)
      ?.limbs;
    for (const limb of limbs ?? []) {
      const place: IAutoMovieVector3 | undefined = sample.feet[limb.bone];
      const joint: IAutoMoviePhysicalJoint | undefined =
        body.profile.joints.find(
          (candidate: IAutoMoviePhysicalJoint): boolean =>
            candidate.child === limb.chain[0],
        );
      if (!place || !joint || !out[joint.parent]) continue;
      const endpoint: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
        goals[limb.bone]!.pose,
        limb.localPoint,
      );
      function poses(
        source: Readonly<
          Record<string, IAutoMovieSamplePhysicalTarget.IResult>
        >,
      ): Record<string, IAutoMovieRigidTransform> {
        return Object.fromEntries(
          Object.entries(source).map(
            ([bone, goal]: [
              string,
              IAutoMovieSamplePhysicalTarget.IResult,
            ]) => [bone, goal.pose],
          ),
        );
      }
      const fitted: IPoseFitted = AutoMovieEnginePhysicalSwingReference.pose({
        profile: body.profile,
        chain: limb.chain,
        base: out[joint.parent]!.pose,
        seed: poses(out),
        authored: poses(goals),
        goal: { x: place.x, y: endpoint.y, z: place.z },
        ...(limb.localPoint ? { localPoint: limb.localPoint } : {}),
        rotation: goals[limb.bone]!.pose.rotation,
        iterations: AutoMovieEnginePhysicalSpanPose.ITERATIONS,
        tolerance: AutoMovieEnginePhysicalSpanPose.TOLERANCE,
      });
      for (const [bone, pose] of Object.entries(fitted.targets))
        out[bone] = {
          pose,
          velocity: goals[bone]?.velocity ?? { x: 0, y: 0, z: 0 },
          angularVelocity: goals[bone]?.angularVelocity ?? { x: 0, y: 0, z: 0 },
        };
    }
    return out;
  }

  /** Inputs for one disturbance pose. */
  export interface IInput {
    /** The body whose disturbance response is sampled. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Sampled authored goals keyed by bone. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;
    /** The current disturbance response sample. */
    sample: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample;
  }

  /** The selection that makes every segment kinematic while a span plays. */
  export const KINEMATIC: string[] = [];

  /** The leg fit's iteration budget. */
  export const ITERATIONS: number = 16;

  /** The leg fit's tolerance, metres. */
  export const TOLERANCE: number = 1e-4;

  /**
   * The body's disturbance response at a time while it plays: after its first
   * push and before it settles. The response is prepared once from the recorded
   * inputs and held on the binding; a restore, which keeps only the inputs,
   * prepares it once again.
   *
   * @param bound The binding holding the prepared responses.
   * @param body The body.
   * @param state Its recovery state, if any.
   * @param seconds The substep's time, local seconds.
   * @returns The response's sample while it plays, from the first substep its
   *   body may be handed to authored poses (`admissible`), else undefined.
   */
  export function play(
    bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "bones" | "spans" | "segments">,
    body: IBody,
    state: IAutoMoviePhysicalRecoveryState | undefined,
    seconds: number,
  ):
    | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
    | undefined {
    const recorded: IAutoMoviePhysicalRecoveryState["span"] = state?.span;
    if (!recorded || seconds <= recorded.seconds) return undefined;
    const at: number = bound.ids.indexOf(body.id);
    let held = bound.spans[at];
    if (held?.input !== recorded) {
      held = {
        input: recorded,
        span: AutoMovieEnginePhysicalBalance.prepareDisturbanceSpan(recorded),
      };
      bound.spans[at] = held;
    }
    if (seconds >= held.span.until) return undefined;
    if (!held.started) {
      if (!handable(bound, body)) return undefined;
      held.started = true;
    }
    return held.span.sample(seconds);
  }

  /**
   * Whether a body's actual poses may be handed to authored ones: every joint's
   * two anchors within the handoff's linear error of each other, the envelope
   * an ownership return starts inside (`assertPhysicalReturnPath`). A joint
   * with a missing pose is not judged.
   *
   * @param input The joints, the poses by bone, world, and the linear error,
   *   metres.
   * @returns Whether every judged joint is inside the envelope.
   */
  export function admissible(input: IAdmissibleInput): boolean {
    return input.joints.every((joint: IAutoMoviePhysicalJoint): boolean => {
      const parent: IAutoMovieRigidTransform | undefined =
        input.poses[joint.parent];
      const child: IAutoMovieRigidTransform | undefined =
        input.poses[joint.child];
      if (!parent || !child) return true;
      return (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            AutoMovieEnginePhysics.physicalSupportPoint(parent, joint.parentFrame.position),
            AutoMovieEnginePhysics.physicalSupportPoint(child, joint.childFrame.position),
          ),
        ) <= input.limit
      );
    });
  }

  /** What `play` reads of a body: its id, joints and handoff limits. */
  export interface IBody extends Pick<
    IAutoMoviePhysicalSimulationInput.IBody,
    "id" | "handoffLimits"
  > {
    /** The body's profile joints. */
    profile: Pick<IAutoMoviePhysicalSimulationInput.IBody["profile"], "joints">;
  }

  /**
   * The body's disturbance response handed back on the first substep after it
   * settles: the recovery state adopts where the response left the body, its
   * centre of mass's shift from the authored one as the root's offset and each
   * foot's place less its authored endpoint as that foot's offset, the walking
   * state's plan, swing and seating cleared so the balance controller starts
   * from the body as it stands.
   *
   * @param bound The binding holding the prepared responses.
   * @param body The body.
   * @param state Its recovery state, written in place.
   * @param goals The authored goals now.
   * @param seconds The substep's time, local seconds.
   */
  export function hand(
    bound: IAutoMovieEnginePhysicalBinding,
    body: IAutoMoviePhysicalSimulationInput.IBody,
    state: IAutoMoviePhysicalRecoveryState | undefined,
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    seconds: number,
  ): void {
    const held = bound.spans[bound.ids.indexOf(body.id)];
    if (!state?.span || !held || held.input !== state.span || held.handed)
      return;
    if (seconds < held.span.until) return;
    held.handed = true;
    const last: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample =
      held.span.sample(held.span.until);
    const authored = AutoMovieEnginePhysics.physicalAuthoredCenter(
      body.profile,
      goals,
    );
    state.rootOffset = {
      x: last.center.x - authored.center.x,
      y: 0,
      z: last.center.z - authored.center.z,
    };
    const offsets: Record<string, IAutoMovieVector3> = { ...state.offsets };
    const limbs = (body.supportTracking?.pattern ?? body.balance?.pattern)
      ?.limbs;
    for (const limb of limbs ?? []) {
      const place: IAutoMovieVector3 | undefined = last.feet[limb.bone];
      const goal: IAutoMovieSamplePhysicalTarget.IResult | undefined =
        goals[limb.bone];
      if (!place || !goal) continue;
      const endpoint: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
        goal.pose,
        limb.localPoint,
      );
      offsets[limb.bone] = {
        x: place.x - endpoint.x,
        y: 0,
        z: place.z - endpoint.z,
      };
    }
    state.offsets = offsets;
    delete state.desired;
    delete state.swing;
    delete state.seating;
    delete state.icp;
    state.revision = (state.revision ?? 0) + 1;
  }

  /** The `input` argument of `admissible`. */
  export interface IAdmissibleInput {
    /** The body's joints, each judged by its two anchors. */
    joints: readonly IAutoMoviePhysicalJoint[];

    /** The actual poses by bone, world; a joint missing one is not judged. */
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** The handoff's linear error, metres. */
    limit: number;
  }
  /*
   * The body's actual poses judged by `admissible`.
   */
  function handable(bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "bones" | "segments">, body: IBody): boolean {
    const at: number = bound.ids.indexOf(body.id);
    const segments = bound.segments?.[at];
    const limit: number | undefined = body.handoffLimits?.maximumLinearError;
    if (!segments || limit === undefined) return true;
    return admissible({
      joints: body.profile.joints,
      poses: Object.fromEntries(
        segments.map(
          (rigid, segment): [string, IAutoMovieRigidTransform] => [
            bound.bones[at]![segment]!,
            { position: rigid.translation(), rotation: rigid.rotation() },
          ],
        ),
      ),
      limit,
    });
  }

  interface IPoseFitted {
    targets: Record<string, IAutoMovieRigidTransform>;
  }
}
