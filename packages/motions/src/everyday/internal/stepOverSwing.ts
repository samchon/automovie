import { AutoMovieEngineVector3, AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { stepOverPath } from "./stepOverPath";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareWalkLegAnkleRange } from "../../compose/locomotion/walkLeg";
import type { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { prepareHumanFootSockets } from "../../posture/internal/humanFootSockets";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";

/*
 * A step over's swinging leg at a second (`stepOver.plan`): the pelvis lowered
 * as the swinging leg reaches for its landing over the second half of its swing
 * and let go of the lowering it asked from where it left over the first, the
 * trail foot's toe-out restored, the ankle kept in its range, the trail foot
 * stepped down onto its ball, and the foot's sockets raised or moved along the
 * landing ramp until each clears the obstacle by its margin. Read from the
 * plan's body, feet, swing windows, path readers and foot socket demands.
 * Parameter scope: What the plan's swing is corrected from.
 * Returns: The swing's correction of a posture at a second.
 */
export function stepOverSwing(
  scope: stepOverSwing.IScope,
): stepOverSwing.Swing {
  const {
    body,
    lead,
    trail,
    yaw,
    end,
    windows,
    heeled,
    prepareSmooth,
    footAt,
    needed,
    advance,
    short,
    requested,
    observe,
    forward,
  }: stepOverSwing.IScope = scope;
  const trailToes: `${AutoMovieHumanSide}Toes` = `${trail}Toes`;
  const leadToes: `${AutoMovieHumanSide}Toes` = `${lead}Toes`;
  // A swinging foot's leg reaches for its landing over the second half
  // of its swing, so the pelvis has come down to where that leg stands
  // when it lands rather than dropping at the contact; over the first
  // half it lets go of the lowering it asked from where it left, so
  // the pelvis does not rise at the toe-off a planted leg had held down.
  function prepareLeg(side: AutoMovieHumanSide): ILeg {
    const { start, end: last }: stepOverPath.IPlan["windows"][AutoMovieHumanSide] =
      windows[side];
    const middle: number = (start + last) / 2;
    return {
      side,
      start,
      end: last,
      middle,
      limb: side === "left" ? "leftLeg" : "rightLeg",
      // Where the foot stands as its swing begins, and where it lands.
      ankle: footAt[side](start).placement.ankle,
      landed: end[side],
      leaving: prepareSmooth(start, middle),
      landing: prepareSmooth(middle, last),
      resolve: prepareResolveHumanPosture(body, requested[side]),
      sockets: prepareHumanFootSockets(body, side),
      observe: observe[side],
      needed: needed[side],
    };
  }
  const leadLeg: ILeg = prepareLeg(lead);
  const trailLeg: ILeg = prepareLeg(trail);
  const heeledTrail: stepOverPath.IPlan["heeled"][AutoMovieHumanSide] =
    heeled[trail];
  const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const rangeOf: ReturnType<typeof prepareWalkLegAnkleRange> =
    prepareWalkLegAnkleRange(body);
  return (channels) => {
    const leadObserved: boolean =
      channels === undefined || channels.includes(leadLeg.limb);
    const trailObserved: boolean =
      channels === undefined || channels.includes(trailLeg.limb);
    return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    footings: Record<
      AutoMovieHumanSide,
      ReturnType<stepOverPath.IPlan["footAt"][AutoMovieHumanSide]>
    >,
    toes: Record<AutoMovieHumanSide, number>,
  ): IAutoMovieMotionHumanPosture => {
    const leg: ILeg | undefined = !footings[lead].planted
      ? leadLeg
      : !footings[trail].planted
        ? trailLeg
        : undefined;
    if (leg === undefined) return posture;
    const {
      side,
      start: leaves,
      end: lands,
      middle,
      limb,
      ankle,
      landed,
      leaving,
      landing,
    }: ILeg = leg;
    const observed: boolean = leg === leadLeg ? leadObserved : trailObserved;
    const hip: IAutoMovieVector3 = hipsAt(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    )[side];
    const lowering: number =
      t < middle
        ? Math.max(0, (1 - leaving(t)) * short(hip, ankle))
        : Math.max(0, landing(t) * short(hip, landed));
    const corrected: IAutoMovieMotionHumanPosture = {
      ...posture,
      limbs: { ...posture.limbs },
      joints: { ...posture.joints },
    };
    if (lowering > 0) {
      corrected.root = {
        ...posture.root,
        y: posture.root.y - lowering,
      };
      hip.y -= lowering;
    }
    if (!observed) return corrected;
    const goal: IAutoMovieHumanLimbGoal = posture.limbs[limb]!;
    const own: IAutoMovieQuaternion = footings[side].placement.rotation;
    const direction: ReturnType<typeof humanFootHeadingPitch> =
      humanFootHeadingPitch(own);
    let rotation: IAutoMovieQuaternion = own;
    if (side === trail) {
      // The folded trailing knee travels in the sagittal plane. Restore
      // the planted foot's toe-out with zero angular rate at each contact.
      const turn: number =
        Math.sin((Math.PI * (t - leaves)) / (lands - leaves)) ** 2;
      rotation = HumanFootRotation(
        direction.heading + AutoMovieEngineMath.wrapDegrees(yaw - direction.heading) * turn,
        direction.pitch,
      );
    }
    const range: ReturnType<ReturnType<typeof prepareWalkLegAnkleRange>> =
      rangeOf(humanFootHeading(rotation));
    const ranged: IAutoMovieQuaternion = range(hip, goal.point, rotation);
    // The trail foot steps down onto its ball, as one steps down into a
    // tub: where its unloaded ankle cannot hold the foot level under the
    // shank, the foot turns toes-down about the ball of its level
    // placement over the landing half, its toes extended to lie on the
    // floor, so the ball and not the ankle meets the landing.
    let start: IAutoMovieVector3 = goal.point;
    if (side === trail && middle <= t && humanFootPitch(ranged) < 0) {
      const pitch: number = humanFootPitch(ranged);
      const onto: number = landing(t);
      start = AutoMovieEngineVector3.prepareLerp(
        goal.point,
        heeledTrail(goal.point, pitch).ankle,
      )(onto);
      corrected.joints[trailToes] = [
        toes[trail] + (Math.max(toes[trail], -pitch) - toes[trail]) * onto,
        0,
        0,
      ];
    }
    corrected.limbs[limb] = { ...goal, point: start, rotation: ranged };
    // Extend the toes by the pitch the unloaded ankle cannot supply.
    // The lead heel, ball and toe then follow their own approach and
    // landing ramps. All three retain the full margin above the obstacle.
    if (side === lead)
      corrected.joints[leadToes] = [
        Math.max(0, direction.pitch - humanFootPitch(ranged)),
        0,
        0,
      ];
    let previousHeight: number = start.y;
    let previousDeficit: number = -Infinity;
    let point: IAutoMovieVector3 = start;
    for (let round: number = 0; round < 6; round++) {
      const posed: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["pose"] =
        leg.resolve(corrected).pose;
      const bones: IAutoMovieResolvedBones = leg.observe(posed);
      let deficit: number = -Infinity;
      let ahead: number = side === trail ? 0 : Infinity;
      // The sockets come heel, ball and toe, as `needed` and `advance` hold them.
      for (const [k, socket] of leg.sockets(bones).entries()) {
        const under: number = leg.needed[k]!(socket.point) - socket.point.y;
        deficit = Math.max(deficit, under);
        if (under > 0.002 && side === trail)
          ahead = Math.max(ahead, advance[k]!(goal.point, socket.point));
      }
      if (deficit <= 0.002) break;

      const decrease: number = previousDeficit - deficit;
      const ratio: number =
        decrease < 1e-3
          ? 1
          : Math.min(4, Math.max(1, (point.y - previousHeight) / decrease));
      previousHeight = point.y;
      previousDeficit = deficit;
      // A heel can swing back over the far face even with its ankle
      // beyond it. Take the shorter correction to the landing ramp
      // when raising the ankle would fold the knee further.
      if (ahead > 0 && ahead < deficit) {
        point = {
          ...point,
          x: point.x + ahead * forward.x,
          z: point.z + ahead * forward.z,
        };
        previousDeficit = -Infinity;
      } else point = { ...point, y: point.y + deficit * ratio };
      corrected.limbs[limb] = {
        ...goal,
        point,
        rotation: range(hip, point, rotation),
      };
    }
    return corrected;
    };
  };
}

/*
 * What a step over's swing reads and what it is.
 */
export namespace stepOverSwing {
  /*
   * What a step-over plan corrects its swing from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The leading foot.
     */
    lead: AutoMovieHumanSide;

    /*
     * The trailing foot.
     */
    trail: AutoMovieHumanSide;

    /*
     * The heading, degrees.
     */
    yaw: number;

    /*
     * Each foot's landing ankle (`stepOverPath.IPlan.end`).
     */
    end: stepOverPath.IPlan["end"];

    /*
     * Each foot's swing window (`stepOverPath.IPlan.windows`).
     */
    windows: stepOverPath.IPlan["windows"];

    /*
     * A foot turned about its ball (`stepOverPath.IPlan.heeled`).
     */
    heeled: stepOverPath.IPlan["heeled"];

    /*
     * The minimum-jerk share of a window (`stepOverPath.IPlan.prepareSmooth`).
     */
    prepareSmooth: stepOverPath.IPlan["prepareSmooth"];

    /*
     * A foot at a second (`stepOverPath.IPlan.footAt`).
     */
    footAt: stepOverPath.IPlan["footAt"];

    /*
     * A socket's least height (`stepOverPath.IPlan.needed`).
     */
    needed: stepOverPath.IPlan["needed"];

    /*
     * A socket's advance along the ramp (`stepOverPath.IPlan.advance`).
     */
    advance: stepOverPath.IPlan["advance"];

    /*
     * The lowering one leg asks of the root (`prepareHumanPostureShort`).
     */
    short: ReturnType<ReturnType<typeof prepareHumanPostureShort>>;

    /*
     * Each foot's socket bones.
     */
    requested: Record<AutoMovieHumanSide, readonly AutoMovieHumanoidBone[]>;

    /*
     * Each foot's socket bones' reader.
     */
    observe: Record<AutoMovieHumanSide, IHumanPoseBones>;

    /*
     * The heading's forward, on the floor.
     */
    forward: IAutoMovieVector3;
  }

  /*
   * The swing's correction of a posture at a second.
   * Parameter posture: The lowered posture, corrected in place.
   * Parameter t: Seconds.
   * Parameter footings: Each foot's placement and plant at the second.
   * Parameter toes: Each foot's toe extension, degrees.
   * Parameter channels: The channels demanded of the plan.
   * Returns: The corrected posture.
   */
  export type Swing = (
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    footings: Record<
      AutoMovieHumanSide,
      ReturnType<stepOverPath.IPlan["footAt"][AutoMovieHumanSide]>
    >,
    toes: Record<AutoMovieHumanSide, number>,
  ) => IAutoMovieMotionHumanPosture;
}

/*
 * What a swinging leg fixes: its window, the ankle it leaves with and the
 * shares of its two halves.
 */
interface ILeg {
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  middle: number;
  limb: AutoMovieHumanLimb;
  ankle: IAutoMovieVector3;
  landed: IAutoMovieVector3;
  leaving: (t: number) => number;
  landing: (t: number) => number;
  resolve: ReturnType<typeof prepareResolveHumanPosture>;
  sockets: ReturnType<typeof prepareHumanFootSockets>;
  observe: IHumanPoseBones;
  needed: stepOverPath.IPlan["needed"][AutoMovieHumanSide];
}
