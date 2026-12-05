import { AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPerturb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStagger,
  IAutoMovieMotionHumanSupportFrame,
  IAutoMovieMotionTarget,
  IAutoMovieResolveBalanceOutcome,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { composeMotionHumanAction } from "../../../phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../../../stance-preparation/humanBaseStill";
import { humanTimingSeconds } from "../../balance/humanTimingSeconds";
import { humanTrunkPoseSway } from "../../../trunk-pose/humanTrunkPoseSway";
import { motionClock } from "../../../phase-clock/motionClock";
import { planHumanAction } from "../../../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrameLocal } from "../../../reference-frames/prepareHumanFrameLocal";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import { prepareReadHumanFoot } from "../../../foot-support/prepareReadHumanFoot";
import { prepareStrikingLegGoals } from "../../../striking-legs/prepareStrikingLegGoals";
import { readStrikingEntryFeet } from "../../../striking-target/readStrikingEntryFeet";
import { AutoMovieMotionHumanReaction } from "../../../../reaction/AutoMovieMotionHumanReaction";
import { collapse } from "../../fall/collapse";
import { STAGGER_FIRST_LANDING } from "../../balance/stagger/STAGGER_FIRST_LANDING";
import { planRecoveredStagger } from "../../balance/stagger/planRecoveredStagger";
import { staggerRecovery } from "../../balance/staggerRecovery";
import type { IAdmittedStagger } from "../../balance/stagger-recovery/IAdmittedStagger";
import { PERTURB_ACTION_ACCEPTS } from "./PERTURB_ACTION_ACCEPTS";
import { PERTURB_ACTION_INTERRUPTS } from "./PERTURB_ACTION_INTERRUPTS";
import { PERTURB_ACTION_PHYSICAL } from "./PERTURB_ACTION_PHYSICAL";
import { preparePerturbStepTime } from "./preparePerturbStepTime";
import { entered as humanSupportFrameEntered } from "../../../carrier-support/human-support-frame/entered";
import { prepareAt as humanSupportFramePrepareAt } from "../../../carrier-support/human-support-frame/prepareAt";
import { entry as humanSupportCarryEntry } from "../../../carrier-support/human-support-carry/entry";
import { prepare as humanForceResponsePrepare } from "../../../grappling/human-force-response/prepare";
import { prepareOf as humanSupportCarryPrepareOf } from "../../../carrier-support/human-support-carry/prepareOf";
import { posture as humanSupportCarryPosture } from "../../../carrier-support/human-support-carry/posture";

/**
 * Plan a perturbation.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the author's outcome is not what the impulse
 * can produce, or the impulse needs more than one capture step.
 */
export function preparePerturb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
): IAutoMovieMotionHumanPrepared {
  const body: IAutoMovieMotionHumanBody = context.body;
  const material: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameEntered(context);
  // A prop-borne entry is read relative to the bearing frame's motion at
  // the onset; ground and partner supports keep the world entry.
  const frame: IAutoMovieMotionHumanSupportFrame.IFrame | undefined =
    material.kind === "prop"
      ? humanSupportFramePrepareAt(context, material)(context.entry.time)
      : undefined;
  const entry: IAutoMovieMotionHumanEntryState =
    frame === undefined
      ? context.entry
      : humanSupportCarryEntry(context, frame);
  const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
  const length: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
      body.measure.hipHeight,
    );
  const w0: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(length);

  // The impulses within one pendulum time constant before the start.
  const impulses: IAutoMovieMotionHumanImpulse[] = (
    context.forces?.(-1 / w0, 0) ?? []
  ).filter(
    (f: IAutoMovieMotionHumanForce): f is IAutoMovieMotionHumanImpulse =>
      f.kind === "impulse",
  );
  const applied: IAutoMovieVector3 = impulses.reduce(
    (
      sum: IAutoMovieVector3,
      f: IAutoMovieMotionHumanImpulse,
    ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, f.impulse),
    { x: 0, y: 0, z: 0 },
  );
  // In the accelerating bearing frame the body feels the inertial load
  // -mass * acceleration. Apply its onset value for the same pendulum time
  // constant as the explicit impulse window. Uniform travel contributes no
  // load, and the entry velocity has already removed that travel.
  const impulse: IAutoMovieVector3 =
    frame === undefined
      ? applied
      : AutoMovieEngineVector3.add(
          applied,
          AutoMovieEngineVector3.scale(frame.acceleration, -model.mass / w0),
        );
  // Prepare both sides' fixed socket demand without observing planted
  // state before the original pose admission and centre measurement. Each
  // bone is asked once, the colliders' first.
  const requestedBones: AutoMovieHumanoidBone[] = [...body.colliders.bones];
  for (const sockets of SOCKETS)
    for (const socket of sockets) {
      const bone: AutoMovieHumanoidBone = body.surfaces.sockets[socket].bone;
      if (!requestedBones.includes(bone)) requestedBones.push(bone);
    }
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    requestedBones,
  )(entry.pose);
  const centre: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model)(
      bones,
    );
  const planted: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
    (side: AutoMovieHumanSide): boolean => entry.feet[side].planted,
  );
  const bearing: readonly AutoMovieHumanSide[] =
    planted.length === 0 ? ["left", "right"] : planted;
  const support: IAutoMovieVector3[] = prepareReadHumanFoot(body)(bones).base(
    bearing,
  );
  // The steps' times are `stagger`'s: each later one after the swing of a
  // recovery step in the push's direction from the heading, the first at
  // the landing of the step `stagger` itself takes, read from its plan.
  const swing: number = preparePerturbStepTime(entry.posture.yaw)(impulse);

  const decide: (first: number) => IAutoMovieResolveBalanceOutcome.IOutcome =
    prepareDecide({
      centre,
      velocity: entry.velocity.linear,
      mass: model.mass,
      impulse,
      length,
      support,
      reach: body.measure.thigh + body.measure.shank,
      margin: body.measure.footLength / 2,
      step: swing,
    });

  // The absorb's bound and the velocity after the impulse do not depend on
  // the step's landing; past the absorb, the landing is the one `stagger`
  // lays for this push, and a push it cannot catch is a fall.
  const balanced: IAutoMovieResolveBalanceOutcome.IOutcome = decide(
    humanTimingSeconds(STAGGER_FIRST_LANDING),
  );
  const magnitude: number = Math.hypot(impulse.x, impulse.z);
  const speed: number = Math.hypot(balanced.velocity.x, balanced.velocity.z);
  const push: IAutoMovieVector3 =
    magnitude > 0
      ? { x: impulse.x / magnitude, y: 0, z: impulse.z / magnitude }
      : { x: 0, y: 0, z: 0 };
  // The side the impulse comes from: a point behind the push.
  const from: IAutoMovieMotionTarget = {
    kind: "point",
    at: AutoMovieEngineVector3.subtract(entry.posture.root, push),
    frame: "world",
  };
  // Past the absorb, the stagger's own admission decides whether its
  // recovery steps catch this push (`staggerRecovery`); a push they do not
  // catch is a fall, and any other refusal of the stagger is this law's.
  const staggered: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams> =
    {
      ...context,
      entry,
      params: { target: from, speed: Math.max(speed, Number.MIN_VALUE) },
    };
  const admitted: IAdmittedStagger | null =
    balanced.outcome === "absorb" ? null : staggerRecovery(staggered);
  const caught: IAutoMovieMotionHumanActionPlan | null =
    admitted === null || admitted.recovery === null
      ? null
      : planRecoveredStagger(staggered, admitted.recovery, admitted.fixed);
  const landing: IAutoMovieMotionEvent | undefined = caught?.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === "caught",
  );
  const outcome: IAutoMovieResolveBalanceOutcome.IOutcome =
    balanced.outcome === "absorb"
      ? balanced
      : caught === null || landing === undefined
        ? { ...balanced, outcome: "fall" }
        : decide(landing.time);
  const requested: NonNullable<
    IAutoMovieMotionHumanPerturb.IParams["outcome"]
  > = context.params.outcome ?? "auto";

  // The two-body outcomes are the two-body response's, which
  // answers them before this law plans its own.
  if (
    requested === "resist" ||
    requested === "yield" ||
    requested === "thrown"
  )
    return finished(humanForceResponsePrepare(context, requested, outcome));
  const asked: PlanAsked = requested;
  const chosen: PlanChosen = asked === "auto" ? outcome.outcome : asked;
  if (asked !== "auto" && asked !== outcome.outcome)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: asked,
      feasible: {
        kind: "range",
        minimum:
          asked === "absorb"
            ? 0
            : asked === "step"
              ? outcome.bounds.absorb
              : outcome.bounds.step,
        maximum:
          asked === "absorb"
            ? outcome.bounds.absorb
            : asked === "step"
              ? outcome.bounds.step
              : null,
        unit: "N s",
      },
      reason: `${frame === undefined ? "an impulse" : "a net balance impulse"} of ${magnitude.toFixed(1)} N s on ${model.mass.toFixed(1)} kg ends in ${outcome.outcome}, not ${asked}`,
      fix: `give an impulse in the feasible range, or the outcome ${outcome.outcome}`,
    });

  // Every outcome is planned on the support as it stands at the onset,
  // then carried by the support's motion. Each contact the plan lays on the
  // ground lies on the bearing material instead, so a fall's seat and back
  // land support-local on a moving deck.
  function preparedRecovery(
    plan: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanPrepared {
    return carry({
      ...prepareHumanPlan(planHumanAction(plan, context)),
      end: plan.end,
      interrupts: PERTURB_ACTION_INTERRUPTS,
      ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
      ...(plan.physicalWindow === undefined
        ? {}
        : { physicalWindow: plan.physicalWindow }),
      ...(plan.balanceWindow === undefined
        ? {}
        : { balanceWindow: plan.balanceWindow }),
    });
  }
  function carry(
    motion: IAutoMovieMotionHumanPrepared,
  ): IAutoMovieMotionHumanPrepared {
    if (material.kind !== "prop") return finished(motion);
    const reader: ReturnType<typeof context.prop> = context.prop(
      material.subject,
    );
    const site = material.point === undefined
      ? undefined
      : reader.prepareSite?.(material.point);
    const world = (t: number): IAutoMovieRigidTransform =>
      site?.(t) ?? reader.frame(t);
    const carryAt: ReturnType<typeof humanSupportCarryPrepareOf> =
      humanSupportCarryPrepareOf(world(context.offset), world);
    function placed(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) => {
        const carry = carryAt(context.offset + t);
        return humanSupportCarryPosture(
          carry,
          read(t, projection, evaluation),
        );
      };
    }
    return finished({
      ...motion,
      contacts: motion.contacts.map((contact) =>
        contact.support.kind === "ground"
          ? { ...contact, support: material }
          : contact,
      ),
      tracks: motion.tracks.map((track): IAutoMovieMotionHumanPreparedTrack => {
        if (track.type !== "posture") return track;
        const {
          still: _still,
          legsStill: _legsStill,
          prepareRead,
          ...moved
        } = track;
        return {
          ...moved,
          read: placed(track.read),
          ...(prepareRead === undefined
            ? {}
            : { prepareRead: (channels) => placed(prepareRead(channels)) }),
        };
      }),
    });
  }
  function finished(
    motion: IAutoMovieMotionHumanPrepared,
  ): IAutoMovieMotionHumanPrepared {
    return { ...motion, physical: PERTURB_ACTION_PHYSICAL, accepts: PERTURB_ACTION_ACCEPTS, interrupts: PERTURB_ACTION_INTERRUPTS };
  }
  if (chosen === "step") {
    if (outcome.steps.length > 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "outcome",
        value: "step",
        feasible: null,
        reason: `the impulse needs ${outcome.steps.length} capture steps; this first pass lays one`,
        fix: "give a smaller impulse, or the outcome fall",
      });
    return preparedRecovery(caught!);
  }
  // A fall goes the way the push goes in the body's frame: a push from
  // behind pitches it forward, one from the side topples it to the other
  // side, and one from ahead knocks it down backward as before.
  if (chosen === "fall") {
    const local: IAutoMovieVector3 = prepareHumanFrameLocal({
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.posture.yaw,
    })(push);
    if (local.z >= -Math.abs(local.x) && Math.hypot(local.x, local.z) > 0)
      return carry(
        collapse({
          ...context,
          entry,
          params: {
            direction: local.z >= Math.abs(local.x) ? "forward" : "sideways",
            side: local.x >= 0 ? "left" : "right",
            target: from,
          },
        }),
      );
    return carry(
      AutoMovieMotionHumanReaction.knockdown({
        ...context,
        entry,
        params: { target: from },
      }),
    );
  }
  return preparedRecovery(absorb(context, outcome, push));
}

/**
 * The absorb: the hips carried along the push and back over the feet by the
 * critically damped pendulum at the body's frequency, the feet planted.
 * Parameter context: The action's context.
 * Parameter outcome: The engine's outcome, for the centre's velocity after the
 * impulse.
 * Parameter push: The push's horizontal direction, world.
 * Returns: The plan.
 */
function absorb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
  outcome: IAutoMovieResolveBalanceOutcome.IOutcome,
  push: IAutoMovieVector3,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const w0: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
  const speed: number = AutoMovieEngineVector3.dot(outcome.velocity, push);

  // Settled to within e^-4 (under 2 %) of the peak: x(t) / x(1 / ω0) =
  // τ e^(1 - τ) at τ = ω0 t, which falls to e^-4 where τ - ln τ = 5.
  const duration: number = SETTLED / w0;
  const clock: IAutoMovieMotionClock = motionClock(duration, [
    { name: "peak", time: 1 / w0 },
  ]);
  const local: IAutoMovieVector3 = prepareHumanFrameLocal({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  })(push);
  const feet: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = readStrikingEntryFeet(context.entry);
  const legsAt: ReturnType<typeof prepareStrikingLegGoals> =
    prepareStrikingLegGoals(body, feet);
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseStill(duration, {
      root: entry.root,
      yaw: entry.yaw,
      pitch: entry.pitch,
      roll: entry.roll,
      joints: entry.joints,
      limbs: {},
    }),
    clock,
    primitives: [
      humanTrunkPoseSway({
        body,
        start: 0,
        end: duration,
        angles: (): IAutoMovieMotionHumanLean.IAngles => ({
          pitch: 0,
          roll: 0,
        }),
        shift: prepareShift(local, speed, w0),
        legs: legsAt,
      }),

      // The sway reads the legs for the hips' height only; the legs stand
      // on the entry's feet through their own channels.
      {
        channels: ["leftLeg", "rightLeg"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPosture => ({
          ...posture,
          limbs: { ...posture.limbs, ...legsAt() },
        }),
      },
    ],
  });

  // Both feet stay planted through the absorb.
  function plant(part: AbsorbPlantPart): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    };
  }
  return {
    ...composed,
    contacts: [plant("leftFoot"), plant("rightFoot")],
    physicalWindow: speed === 0 ? null : { start: 0, end: duration },
  };
}

/**
 * Prepare the balance outcome the engine decides from the impulse.
 * Parameter inputs: The body's centre, velocity, mass, the impulse, the
 * pendulum's length, the support, the reach, the margin and the step's swing.
 * Returns: The reader of the outcome by the first step's landing, seconds.
 */
function prepareDecide(
  inputs: Omit<IAutoMovieResolveBalanceOutcome.IProps, "first">,
): (first: number) => IAutoMovieResolveBalanceOutcome.IOutcome {
  const { centre, velocity, impulse, at, support, ...fixed } = inputs;
  const decide: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieBalanceOutcome
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieBalanceOutcome(fixed);
  return (first: number): IAutoMovieResolveBalanceOutcome.IOutcome =>
    decide({
      centre,
      velocity,
      impulse,
      ...(at === undefined ? {} : { at }),
      support,
      first,
    });
}

/**
 * Prepare the hips' travel along the push at a second: the critically damped
 * pendulum's `speed t e^(-w0 t)`.
 * Parameter local: The push's horizontal direction in the body's frame.
 * Parameter speed: The centre's speed along the push, m/s.
 * Parameter w0: The pendulum's frequency, radians per second.
 * Returns: The reader of the hips' shift, metres.
 */
function prepareShift(
  local: IAutoMovieVector3,
  speed: number,
  w0: number,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(local, speed * t * Math.exp(-w0 * t));
}

/**
 * The absorb's settling time in pendulum time constants: the root of τ - ln τ
 * = 5 past the peak at τ = 1, where the critically damped travel τ e^(1 - τ)
 * of the peak has fallen to e^-4. Newton's method on the convex g(τ) = τ - ln
 * τ - 5 from τ = 7, right of the root, decreases monotonically onto it; eight
 * steps reach the double's precision.
 */
const SETTLED: number = ((): number => {
  let tau: number = 7;
  for (let i: number = 0; i < 8; i++)
    tau -= (tau - Math.log(tau) - 5) / (1 - 1 / tau);
  return tau;
})();

/**
 * The alternatives of `AbsorbPlantPart`'s site.
 */
type AbsorbPlantPart = "leftFoot" | "rightFoot";

/**
 * The alternatives of `PlanChosen`'s site.
 */
type PlanChosen = "absorb" | "step" | "fall";

/**
 * The alternatives of `PlanAsked`'s site.
 */
type PlanAsked = "auto" | "absorb" | "step" | "fall";

/**
 * Each side's heel, ball and toe sockets, left then right.
 */
const SOCKETS: readonly (readonly PlanSocket[])[] = [
  ["heelLeft", "ballLeft", "toeLeft"],
  ["heelRight", "ballRight", "toeRight"],
];

/**
 * The alternatives of `PlanSocket`'s site.
 */
type PlanSocket =
  | "heelLeft"
  | "ballLeft"
  | "toeLeft"
  | "heelRight"
  | "ballRight"
  | "toeRight";
