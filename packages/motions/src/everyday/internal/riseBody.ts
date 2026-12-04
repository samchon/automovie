import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { TrajectoryHumanLegsSeeded } from "../../internal/rider-placement/mount-transfers/TrajectoryHumanLegsSeeded";
import {
  prepareHumanArmChainContinued,
} from "../../internal/arm-trajectory/prepareHumanArmChainContinued";
import { prepareHumanTrunkPoseIncline } from "../../internal/trunk-pose/prepareHumanTrunkPoseIncline";
import { prepareHumanTrunkPosePelvisLimit } from "../../internal/trunk-pose/prepareHumanTrunkPosePelvisLimit";
import { trajectoryHumanLegs } from "../../internal/limb-swivel/trajectoryHumanLegs";
import type { prepareStandingLegs } from "../../internal/foot-support/prepareStandingLegs";
import { prepareLowerHumanPosture } from "../../internal/body-kinematics/prepareLowerHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { easeHumanArms } from "./easeHumanArms";
import type { prepareRiseFeet } from "../../internal/floor-support/recovery/prepareRiseFeet";
import { prepareRisePalmRoll } from "./prepareRisePalmRoll";
import { prepareRiseRested } from "./prepareRiseRested";
import { prepareSeatedPalms } from "../../internal/rider-placement/mount-transfers/prepareSeatedPalms";
import type { prepareSeatedRoot } from "./prepareSeatedRoot";
import { seated } from "./seated";
import { seatedHands } from "./seatedHands";
import type { seatedHandsThighs } from "./seatedHandsThighs";

/*
 * A rise's body at a second (`rise.plan`): the edging forward and the feet
 * drawn back while seated, then the seat socket's path forward and up over the
 * drawn feet with the trunk flexing and returning upright, the legs planned
 * once over the rise, the hands resting on the thighs or the armrests and
 * leaving them, the palms rolled as they bear and the bearing arm chain
 * continued until they are released. Read from the plan's context, body, seat
 * trajectory, feet and timing.
 * Parameter scope: What the plan's body is read from.
 * Returns: The risen posture at a second, and the hands that settle onto
 * their rests while the feet are drawn.
 */
export function riseBody(scope: riseBody.IScope): riseBody.IBody {
  const {
    context,
    body,
    yaw,
    pitch0,
    relaxed,
    legged,
    legsAt,
    rests,
    entryRoot,
    edged,
    edging,
    begin,
    goal,
    drawn,
    swings,
    prepared,
    away,
    rising,
    flex,
    pitchAt,
    peak,
    duration,
    seatOff,
    releasing,
    released,
    STOOD,
    LAG,
  }: riseBody.IScope = scope;
  const rootOf: ReturnType<typeof seated.prepareRoot> =
    seated.prepareRoot(body);
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const pelvisLimit: ReturnType<typeof prepareHumanTrunkPosePelvisLimit> =
    prepareHumanTrunkPosePelvisLimit(body);
  const poseBones: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  // The rising body with its legs' goals at a second, before the hands.
  function bodyAt(t: number): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...relaxed };
    if (t < prepared) {
      const socket: IAutoMovieVector3 =
        edged !== undefined ? edged(share(t / edging)) : begin;
      const root: IAutoMovieVector3 = entryRoot(socket);
      return {
        root,
        yaw,
        pitch: pitch0,
        roll: 0,
        joints,
        limbs: legsAt(root, t),
      };
    }
    const u: number = t - prepared;
    const forward: number = share((u - away) / (STOOD * rising - away));
    const up: number = share(
      (u - away - LAG * rising) / ((STOOD - LAG) * rising - away),
    );
    const socket: IAutoMovieVector3 = {
      x: begin.x + (goal.x - begin.x) * forward,
      y: begin.y + (goal.y - begin.y) * up,
      z: begin.z + (goal.z - begin.z) * forward,
    };
    const pitch: number =
      u < flex
        ? pitchAt(u, peak)
        : peak * (1 - share((u - flex) / (rising - flex)));
    const tilt: ReturnType<ReturnType<typeof prepareHumanTrunkPoseIncline>> =
      incline(
        joints,
        pitch,
        pelvisLimit(rootOf(socket, { yaw, pitch: 0, roll: 0 }), yaw, drawn),
      );
    const root: IAutoMovieVector3 = rootOf(socket, {
      yaw,
      pitch: tilt.pitch,
      roll: 0,
    });
    return {
      root,
      yaw,
      pitch: tilt.pitch,
      roll: 0,
      joints: tilt.joints,
      limbs: legged(root, drawn),
    };
  }
  // The legs planned once over the rise from the legs it is entered with,
  // on the lowered body the hands rest on (`trajectoryHumanLegs`): every reader
  // places the thighs the hands lie on alike.
  const legs: TrajectoryHumanLegsSeeded = trajectoryHumanLegs({
    body,
    posture: (t: number): IAutoMovieMotionHumanPosture => lower(bodyAt(t)),
    span: { start: 0, end: duration },
    instants: [prepared, seatOff],
    entry: context.entry.pose,
  });
  // The palms bear where they lie as the rise begins
  // (`seated.prepareEntered`) and stay there as the trunk leans over them: a
  // bearing hand does not slide along its thigh.
  const enteredAt: ReturnType<typeof seated.prepareEntered> | undefined =
    rests?.left === undefined || rests?.right === undefined
      ? seated.prepareEntered(body, context.entry.pose)
      : undefined;
  const enteredLeft: number | undefined =
    rests?.left === undefined ? Math.max(0, enteredAt!("left")) : undefined;
  const enteredRight: number | undefined =
    rests?.right === undefined ? Math.max(0, enteredAt!("right")) : undefined;
  const entered: seatedHandsThighs.Slides = {
    ...(enteredLeft === undefined ? {} : { left: enteredLeft }),
    ...(enteredRight === undefined ? {} : { right: enteredRight }),
  };
  // A palm resting on its thigh is laid where its flat hand reaches past the
  // palm toward the thigh, and that reach is the flat shape's alone; the
  // thigh's skin rides its bone. Both are measured once for the rise, as a
  // bone attachment keeps its local frame and only the bone moves (Godot
  // `BoneAttachment3D`), so a read of a second places them on the thighs it
  // reads and resolves no hand.
  const palms: seatedHandsThighs.PalmRests | undefined =
    entered.left === undefined && entered.right === undefined
      ? undefined
      : prepareSeatedPalms(body, context.entry.posture);
  // A palm kept where it rested leaves its arm's reach when the drawn foot
  // lowers the knee under it: the arm straightens and the hand stands off the
  // thigh until the trunk leans over it. Each palm therefore slides back along
  // its thigh over its own foot's swing, to the farthest slide whose wrist
  // lies within the arm's softened reach of its shoulder: the shoulder-to-
  // elbow and elbow-to-wrist lengths summed and scaled by the soften ratio at
  // which a two-bone chain starts falling behind its target before it goes
  // flat (`SOFTEN`; ozz-animation `IKTwoBoneJob::soften`), so the arm bears
  // bent, never locked straight. The slide is found once, on the body with its
  // feet drawn (`prepared`), before the trunk leans.
  const reached: seatedHandsThighs.Slides = reachable();
  function reachable(): seatedHandsThighs.Slides {
    const leftNear: boolean = (entered.left ?? 0) > 0;
    const rightNear: boolean = (entered.right ?? 0) > 0;
    if (!leftNear && !rightNear) return { ...entered };
    const lowered: IAutoMovieMotionHumanPosture = lower(
      legs(bodyAt(prepared), prepared),
    );
    const drawnBones: IAutoMovieResolvedBones = poseBones(
      resolve(lowered).pose,
    );
    // The farthest slide of one palm whose wrist lies within the softened
    // reach of its shoulder, from the slide it is entered with.
    function slideOf(side: AutoMovieHumanSide, from: number): number {
      const left: boolean = side === "left";
      const shoulder: IAutoMovieVector3 =
        drawnBones[
          left
            ? AutoMovieEngineBoneIndex.leftUpperArm
            : AutoMovieEngineBoneIndex.rightUpperArm
        ]!.worldPosition;
      const elbow: IAutoMovieVector3 =
        drawnBones[
          left
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!.worldPosition;
      const span: number =
        SOFTEN *
        (AutoMovieEngineVector3.distance(shoulder, elbow) +
          AutoMovieEngineVector3.distance(
            elbow,
            drawnBones[
              left
                ? AutoMovieEngineBoneIndex.leftHand
                : AutoMovieEngineBoneIndex.rightHand
            ]!.worldPosition,
          ));
      const placed: ReturnType<typeof seatedHands.prepareHands> =
        seatedHands.prepareHands(body, side, palms);
      // Whether the wrist laid at a slide lies beyond the softened reach.
      const far = (slide: number): boolean => {
        const arms: IAutoMovieMotionHumanPosture["limbs"] = placed(
          lowered,
          left ? { left: slide } : { right: slide },
        );
        return (
          AutoMovieEngineVector3.distance(
            (left ? arms.leftArm : arms.rightArm)!.point,
            shoulder,
          ) > span
        );
      };
      let near: number = 0;
      let beyond: number = from;
      if (!far(beyond)) return from;
      if (far(near)) return 0;
      while (beyond - near > SLIDE_RESOLUTION) {
        const middle: number = (near + beyond) / 2;
        if (far(middle)) beyond = middle;
        else near = middle;
      }
      return near;
    }
    return {
      ...entered,
      ...(leftNear ? { left: slideOf("left", entered.left!) } : {}),
      ...(rightNear ? { right: slideOf("right", entered.right!) } : {}),
    };
  }
  // A palm's slide at a second: where it rested, eased over its own foot's
  // swing to the slide its arm reaches.
  function slideAt(
    t: number,
    from: number,
    to: number,
    swing: readonly [number, number] | undefined,
  ): number {
    const [start, end]: readonly [number, number] = swing ?? [0, prepared];
    return to === from || end <= start
      ? from
      : from +
          (to - from) * share((t - start) / (end - start));
  }
  function kept(t: number): seatedHandsThighs.Slides {
    return {
      ...(entered.left === undefined
        ? {}
        : {
            left: slideAt(
              t,
              entered.left,
              reached.left ?? entered.left,
              swings.left,
            ),
          }),
      ...(entered.right === undefined
        ? {}
        : {
            right: slideAt(
              t,
              entered.right,
              reached.right ?? entered.right,
              swings.right,
            ),
          }),
    };
  }
  const rested: ReturnType<typeof prepareRiseRested> = prepareRiseRested(
    body,
    rests,
    yaw,
    palms,
  );
  function risingPosture(t: number): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.min(duration, Math.max(0, t));
    return rested(
      legs(bodyAt(clamped), clamped),
      clamped < prepared
        ? 1
        : 1 - share((clamped - prepared - away) / releasing),
      kept(clamped),
    );
  }
  const palmRoll: ReturnType<typeof prepareRisePalmRoll> = prepareRisePalmRoll(
    body,
    risingPosture(seatOff),
    [
      ...(rests?.left === undefined ? (["left"] as const) : []),
      ...(rests?.right === undefined ? (["right"] as const) : []),
    ],
  );
  function supported(t: number): IAutoMovieMotionHumanPosture {
    return palmRoll(
      risingPosture(t),
      share((t - prepared) / away) * (1 - share((t - seatOff) / releasing)),
    );
  }
  // The hands bear on the thighs or the armrests and leave them on the
  // fitted trajectory (`prepareHumanArmChainContinued`), each instant
  // continuing the swivel the one before chose, and the trajectory planning any
  // change of elbow path it meets. The trajectory fits the hands' rest at its
  // instants once, as the plan is made, and writes the arms and digits it
  // fitted (`angles`), so a second reads only the rising body beneath them:
  // the hands' rest on the moving thighs is solved at the trajectory's instants,
  // never per read.
  const bearing: (
    t: number,
    now?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareHumanArmChainContinued(
    body,
    released,
    supported,
    ["left", "right"],
    "angles",
  );
  // The rising body at a second with no hands resting: the base the trajectory's
  // arms are written on.
  function bare(t: number): IAutoMovieMotionHumanPosture {
    const clamped: number = Math.min(duration, Math.max(0, t));
    return lower(legs(bodyAt(clamped), clamped));
  }
  // The release's last stretch hands each arm over from its fitted trajectory to
  // the hanging arm the rise stands with from `released` on (`risingPosture`):
  // its joints and its digits' eased onto the hanging ones by an IK weight
  // falling to nothing (ozz-animation `IKTwoBoneJob::weight`, which lerps the
  // IK correction toward identity, `ik_two_bone_job.cc`; Godot's modifier
  // `influence`, `Skeleton3D`), so a read meets the standing arm at `released`
  // exactly instead of jumping to its twist. Over that stretch the trajectory's
  // target is already by the hanging hand, so the easing turns the arm about
  // the hand rather than moving the hand onto the thigh.
  const hanging: IAutoMovieMotionHumanPosture["joints"] = bare(released).joints;
  const handover: number = released - HANDOVER * releasing;
  // A hand the rise is entered with off the rest its trajectory lays at the start
  // (farther than the skin the tangle audit allows) settles onto it while the
  // feet are drawn: its arm eased from the entered one onto the trajectory by an
  // IK weight rising from nothing, as the release hands it over at the end,
  // instead of snapping there in the entry's cut. A hand entered at its rest
  // is read on the trajectory from the start, as before.
  const settling: easeHumanArms.ISettling =
    prepared > 0
      ? easeHumanArms.prepareSettling(body)(
          bearing(0, bare(0)),
          context.entry.pose,
        )
      : { sides: {}, joints: {} };
  const settles: Partial<Record<AutoMovieHumanSide, true>> = settling.sides;
  const settle: ReturnType<typeof easeHumanArms.prepareEased> =
    easeHumanArms.prepareEased(
      body,
      easeHumanArms.on(settling),
      (bone: AutoMovieHumanoidBone) => settling.joints[bone],
      (): undefined => undefined,
    );
  const handing: ReturnType<typeof easeHumanArms.prepareEased> =
    easeHumanArms.prepareEased(
      body,
      (): boolean => true,
      (): undefined => undefined,
      (bone: AutoMovieHumanoidBone) => hanging[bone] ?? REST,
    );
  function rose(t: number): IAutoMovieMotionHumanPosture {
    if (t >= released) return risingPosture(t);
    const fitted: IAutoMovieMotionHumanPosture = bearing(t, bare(t));
    if (t < prepared && (settles.left || settles.right))
      return settle(fitted, share(t / prepared));
    if (t <= handover) return fitted;
    return handing(fitted, share((t - handover) / (released - handover)));
  }

  return { posture: rose, settles };
}

/*
 * What a rise's body reads.
 */
export namespace riseBody {
  /*
   * A rise's body.
   */
  export interface IBody {
    /*
     * The risen posture at a second since the rise's start.
     */
    posture: (t: number) => IAutoMovieMotionHumanPosture;

    /*
     * The hands entered off their rests, which settle onto them while the
     * feet are drawn (`prepared`).
     */
    settles: Partial<Record<AutoMovieHumanSide, true>>;
  }

  /*
   * What a rise plan reads its body from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The seated heading, degrees.
     */
    yaw: number;

    /*
     * The entry's trunk pitch, degrees.
     */
    pitch0: number;

    /*
     * The relaxed upright joints.
     */
    relaxed: IAutoMovieMotionHumanPosture["joints"];

    /*
     * The legs' goals on a root over set feet (`stand.prepareLegs`).
     */
    legged: ReturnType<ReturnType<typeof prepareStandingLegs>>;

    /*
     * The legs while the feet are drawn back (`prepareRiseFeet`).
     */
    legsAt: ReturnType<typeof prepareRiseFeet>;

    /*
     * The seat's armrests the hands push on, if any.
     */
    rests: IAutoMovieMotionHumanSeated.ISeat["armrests"];

    /*
     * The seated root from a socket (`prepareSeatedRoot`).
     */
    entryRoot: ReturnType<typeof prepareSeatedRoot>;

    /*
     * The socket's edging forward on the seat, if it edges.
     */
    edged: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> | undefined;

    /*
     * The edging's seconds.
     */
    edging: number;

    /*
     * The socket where the rise begins.
     */
    begin: IAutoMovieVector3;

    /*
     * The socket where the rise stands.
     */
    goal: IAutoMovieVector3;

    /*
     * The drawn feet.
     */
    drawn: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * Each drawn foot's swing back, seconds; none for a foot left where it
     * was.
     */
    swings: Partial<Record<AutoMovieHumanSide, readonly [number, number]>>;

    /*
     * The seconds before the rise, edging and drawing the feet.
     */
    prepared: number;

    /*
     * The rise's seconds to seat-off.
     */
    away: number;

    /*
     * The rise's seconds.
     */
    rising: number;

    /*
     * The trunk's flexion seconds.
     */
    flex: number;

    /*
     * The trunk's pitch while it flexes.
     * Parameter t: Seconds of the rise.
     * Parameter peak: The peak flexion, degrees.
     * Returns: The pitch, degrees.
     */
    pitchAt: (t: number, peak: number) => number;

    /*
     * The peak trunk flexion, degrees.
     */
    peak: number;

    /*
     * The plan's seconds.
     */
    duration: number;

    /*
     * Seat-off, seconds.
     */
    seatOff: number;

    /*
     * The hands' release's seconds.
     */
    releasing: number;

    /*
     * When the hands are released, seconds.
     */
    released: number;

    /*
     * The share of the rise at which the socket stands (`rise.STOOD`).
     */
    STOOD: number;

    /*
     * The socket's rise's delay behind its forward travel (`rise.LAG`).
     */
    LAG: number;
  }
}

/*
 * The resolution a palm's reachable slide is found to, metres: a millimetre,
 * the hand's tolerance on its rest.
 */
const SLIDE_RESOLUTION: number = 0.001;

/*
 * The share of a two-bone chain's length past which its reach is softened: the
 * ratio ozz-animation's two-bone IK sample runs with (`soften_ = .97f`,
 * `samples/two_bone_ik/sample_two_bone_ik.cc` at 744eb9d99f60), the job
 * letting the chain fall behind its target from there so it never snaps flat
 * (`include/ozz/animation/runtime/ik_two_bone_job.h`, `soften`).
 */
const SOFTEN: number = 0.97;

/*
 * The share of a rise's release, at its end, over which each arm is handed
 * over from its fitted trajectory to the hanging arm: the release's last 30%,
 * where the trajectory's target has come to the hanging hand. Measured on the
 * office take: handed over at 30% or 50% of the release, no hand comes nearer
 * either thigh than before, with the smaller frame-to-frame steps at 30%;
 * handed over across the whole release, the hanging arm (held in the trunk's
 * frame while the trunk is still pitched) carries the hands 33-66 mm into the
 * thighs.
 */
const HANDOVER: number = 0.3;

/*
 * A joint the hanging arm leaves unwritten.
 */
const REST: readonly [number, number, number] = [0, 0, 0];
