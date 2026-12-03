import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLegGoal } from "../../compose/internal/humanLegGoal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { kneelKeys } from "./kneelKeys";
import {
  type kneelLiftedFoot,
  prepareKneelLiftedFoot,
} from "./kneelLiftedFoot";
import type { kneelPhaseTable } from "./kneelPhaseTable";
import type { prepareKneelClock } from "./prepareKneelClock";
import { prepareKneelFoot } from "./prepareKneelFoot";
import type { prepareKneelPhases } from "./prepareKneelPhases";
import { prepareHumanTrunkPoseTip } from "../../compose/internal/humanTrunkPoseTip";

/*
 * A kneel's body at a second (`kneel.plan`): while it stands on its feet the
 * hips run their trajectory along the heading and ride as high as the less extended
 * leg reaches its foot, capped after the foot lands, the pelvis tipped to keep
 * the leg behind within the hip's extension; on a fixed root line the hips
 * follow it; each moving foot is turned toes down about its toe pads as a
 * weightless ankle reaches. Read from the plan's body, keys, phase geometry,
 * clock, trajectories and landing heights.
 * Parameter scope: What the plan's body is written from.
 * Returns: The writer of the body at a second.
 */
export function prepareKneelWrite(
  scope: kneelWrite.IScope,
): (
  landing: kneelWrite.ILanding,
  trajectories: readonly (kneelWrite.Trajectory | undefined)[],
) => kneelWrite.Write {
  const {
    body,
    standing,
    yaw,
    keys,
    phases,
    solved,
    kneeling,
    aside,
    length,
    geometry,
    at,
    weightAt,
    REACH,
    EASE,
  }: kneelWrite.IScope = scope;
  // The pelvis's forward tip, and each moving foot's turn, fixed by the body.
  const lean: ReturnType<typeof kneelKeys.prepareLean> = kneelKeys.prepareLean(
    body,
    solved.forward,
  );
  const lifted: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareKneelLiftedFoot>
  > = {
    left: prepareKneelLiftedFoot(body, "left"),
    right: prepareKneelLiftedFoot(body, "right"),
  };
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const legGoal: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanLegGoal>
  > = {
    left: prepareHumanLegGoal(body, "left"),
    right: prepareHumanLegGoal(body, "right"),
  };
  const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
    prepareHumanTrunkPoseTip(body);
  const lowerOnto: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)();
  // Each phase's feet between its two keys: whether a foot stays, and where in
  // the phase it lifts off and strikes.
  const transitions: Record<AutoMovieHumanSide, ITransition>[] = phases.map(
    (phase: kneelPhaseTable.IPhase): Record<AutoMovieHumanSide, ITransition> => {
      const transition = (side: AutoMovieHumanSide): ITransition => {
        const leftKey: kneelKeys.IFoot = keys[phase.from]!.feet[side];
        const nextKey: kneelKeys.IFoot = keys[phase.to]!.feet[side];
        return {
          still: kneelKeys.still(leftKey, nextKey),
          lift: prepareKneelFoot.departure(leftKey, nextKey),
          strike: prepareKneelFoot.arrival(leftKey, nextKey),
        };
      };
      return { left: transition("left"), right: transition("right") };
    },
  );
  // A moving foot turns down about its toe pads before rotating freely above
  // the floor. A flat plant eases this turn in and out.
  function weight(
    { still, lift, strike }: ITransition,
    linear: number,
    duration: number,
  ): number {
    return still
      ? 0
      : linear < lift
        ? share(linear / lift)
        : linear > strike
          ? 1 - share((linear - strike) / (1 - strike))
          : Math.min(
              lift > 0
                ? 1
                : Math.max(0, Math.min(1, (linear * duration) / EASE)),
              strike < 1
                ? 1
                : Math.max(0, Math.min(1, ((1 - linear) * duration) / EASE)),
            );
  }
  function prepareFrame(t: number): IKneelWriteFrame {
    const { phase, index, u, linear }: ReturnType<typeof at> = at(t);
    const { feet, root }: ReturnType<typeof prepareKneelPhases>[number] =
      geometry[index]!;
    const { left, right }: Record<AutoMovieHumanSide, ITransition> =
      transitions[index]!;
    return {
      phase,
      u,
      left: feet.left(u, linear),
      right: feet.right(u, linear),
      leftWeight: weight(left, linear, phase.duration),
      rightWeight: weight(right, linear, phase.duration),
      fixed: root?.(u),
    };
  }
  function height(
    ankle: IAutoMovieVector3,
    hip: IAutoMovieVector3,
    flat: IAutoMovieVector3,
    reach: number,
  ): number {
    const distance: number = Math.hypot(
      ankle.x - (flat.x + hip.x),
      ankle.z - (flat.z + hip.z),
    );
    return ankle.y + Math.sqrt(Math.max(0, reach * reach - distance * distance)) - hip.y;
  }
  return (
    landing: kneelWrite.ILanding,
    trajectories: readonly (kneelWrite.Trajectory | undefined)[],
  ): kneelWrite.Write => {
  function place(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    frame: IKneelWriteFrame,
    along?: number,
  ): IAutoMovieMotionHumanPosture {
    const { phase, u, fixed }: IKneelWriteFrame = frame;
    const pair: number = phase.from + phase.to;
    let root: IAutoMovieVector3;
    let pitch: number = 0;

    // A phase with no fixed root line is one the hips cross on their feet,
    // along the balance trajectory.
    if (fixed === undefined) {
      const step: number = pair === 3 ? 1 : phase.from === 0 ? u : 1 - u;
      const low: number = pair === 1 ? 0 : phase.from === 1 ? u : 1 - u;
      // The fourth power keeps the hips on the balance trajectory through most
      // of a phase and brings them to the key late (provisional profile).
      let s: number;
      if (along !== undefined) s = along;
      else {
        const trajectory: number =
          trajectories[phase.from < phase.to ? 0 : 1]?.(t) ?? 0;
        s = pair === 3
          ? trajectory + (kneeling - trajectory) * low ** 4
          : phase.from === 1
            ? trajectory * (1 - u ** 4)
            : trajectory;
      }
      // A knee placed aside carries the hips aside as the foot travels.
      const flat: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          standing.root,
          AutoMovieEngineVector3.scale(solved.forward, s),
        ),
        AutoMovieEngineVector3.scale(aside, share(step)),
      );
      const reach: number =
        (solved.extension + (REACH - solved.extension) * step) * length;
      const high: number = Math.min(
        height(frame.left.placement.ankle, solved.rest.left, flat, reach),
        height(frame.right.placement.ankle, solved.rest.right, flat, reach),
      );
      // Once the foot has landed the hips never ride above the straight
      // way between the neighbouring states' heights.
      const key: number | undefined = landing.key;
      const balanced: number | undefined = landing.balanced;
      const landed: number | undefined =
        key === undefined || balanced === undefined
          ? key
          : key + weightAt(t) * (balanced - key);
      const cap: number =
        landed === undefined || (pair === 1 && phase.from === 0)
          ? Infinity
          : pair === 3
            ? landed + (keys[2]!.root.y - landed) * low
            : landed + (standing.root.y - landed) * u;
      root = { ...flat, y: Math.min(high, cap) };
      pitch = lean(
        {
          left: AutoMovieEngineVector3.add(root, solved.rest.left),
          right: AutoMovieEngineVector3.add(root, solved.rest.right),
        },
        {
          left: frame.left.placement.ankle,
          right: frame.right.placement.ankle,
        },
      );
    } else root = fixed;
    const placed: IAutoMovieMotionHumanPosture = tip(
      { ...posture, root, yaw },
      pitch,
      0,
    );
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(placed),
      { x: 0, y: 0, z: 1 },
    );
    for (const side of ["left", "right"] as const) {
      const weight: number = side === "left" ? frame.leftWeight : frame.rightWeight;
      // A foot rolling on its toe pads bears, but its goal is free to turn
      // over them; it is held as planted once it rests at its key.
      const goal: IAutoMovieHumanLimbGoal = legGoal[side](
        placed,
        frame[side].placement,
        frame[side].planted && weight === 0,
      );
      const turned: kneelLiftedFoot.IFoot = lifted[side](
        AutoMovieEngineVector3.add(root, solved.rest[side]),
        goal,
        frame[side].toes,
        weight,
        forward,
      );
      limbs[`${side}Leg`] = turned.goal;
      joints[`${side}Toes`] = [turned.toes, 0, 0];
    }
    return lowerOnto({ ...placed, joints, limbs });
  }

  function write(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    along?: number,
  ): IAutoMovieMotionHumanPosture {
    return place(posture, t, prepareFrame(t), along);
  }
  write.prepare = (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): ((along: number) => IAutoMovieMotionHumanPosture) => {
    const frame: IKneelWriteFrame = prepareFrame(t);
    return (along: number): IAutoMovieMotionHumanPosture =>
      place(posture, t, frame, along);
  };

  return write;
  };
}

interface IKneelWriteFrame {
  phase: kneelPhaseTable.IPhase;
  u: number;
  left: ReturnType<ReturnType<typeof prepareKneelPhases>[number]["feet"]["left"]>;
  right: ReturnType<ReturnType<typeof prepareKneelPhases>[number]["feet"]["right"]>;
  leftWeight: number;
  rightWeight: number;
  fixed: IAutoMovieVector3 | undefined;
}

/*
 * A foot's course between two keys: whether it stays, and the shares of the
 * phase at which it lifts off and strikes.
 */
interface ITransition {
  still: boolean;
  lift: number;
  strike: number;
}

/*
 * What a kneel's body writer reads and what it is.
 */
export namespace kneelWrite {
  /*
   * What a kneel plan writes its body from.
   */
  export interface IScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The standing posture.
     */
    standing: IAutoMovieMotionHumanPosture;

    /*
     * The standing heading, degrees.
     */
    yaw: number;

    /*
     * The key states.
     */
    keys: kneelKeys.IKey[];

    /*
     * The phases between the keys, the ones the clock names.
     */
    phases: kneelPhaseTable.IPhase[];

    /*
     * The solved keys.
     */
    solved: kneelKeys.IKeys;

    /*
     * The kneeling hips' distance along the heading, metres.
     */
    kneeling: number;

    /*
     * The kneeling hips' offset aside, metres.
     */
    aside: IAutoMovieVector3;

    /*
     * The leg's length, metres.
     */
    length: number;

    /*
     * Each phase's feet and root line (`prepareKneelPhases`).
     */
    geometry: ReturnType<typeof prepareKneelPhases>;

    /*
     * The phase at a second (`prepareKneelClock`).
     */
    at: ReturnType<typeof prepareKneelClock<kneelPhaseTable.IPhase>>;

    /*
     * The balance weight at a travel time.
     * Parameter t: Travel seconds.
     * Returns: The weight.
     */
    weightAt: (t: number) => number;

    /*
     * The stepping leg's extension share (`kneel.REACH`).
     */
    REACH: number;

    /*
     * The lifted foot's turn's ease, seconds.
     */
    EASE: number;
  }

  /*
   * The hips' landed heights, once they are known: on the step's own
   * trajectory, and on the balance trajectory.
   */
  export interface ILanding {
    /*
     * The height on the step's own trajectory, metres, or undefined before it
     * is read.
     */
    key: number | undefined;

    /*
     * The height on the balance trajectory, metres, or undefined before it is
     * read.
     */
    balanced: number | undefined;
  }

  /*
   * The hips' place along the heading at a time.
   * Parameter t: Travel seconds.
   * Returns: The distance, metres.
   */
  export type Trajectory = (t: number) => number;

  /*
   * The body at a time.
   * Parameter posture: The posture under the body.
   * Parameter t: Travel seconds.
   * Parameter along: The hips' place along the heading asked by a trajectory's solve.
   * Returns: The posture.
   */
  export interface Write {
    (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      along?: number,
    ): IAutoMovieMotionHumanPosture;

    /** Read the foot phase once for the hip corrections at a single key. */
    prepare(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): (along: number) => IAutoMovieMotionHumanPosture;
  }
}
