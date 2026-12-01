import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanAdaptiveKnots } from "../../posture/internal/prepareHumanAdaptiveKnots";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanArmAngles } from "./AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmCarry } from "./AutoMovieMotionHumanArmCarry";
import { AutoMovieMotionHumanArmTrajectory } from "./AutoMovieMotionHumanArmTrajectory";
import { motionHumanArmJointCarry } from "./motionHumanArmJointCarry";

/*
 * The knot trajectory of a joint-space carry (`motionHumanArmJointCarry`):
 * over each stretch the display reads it on, the carry solved once, when the
 * action is prepared, at knots placed adaptively by AutoKnots (Vitenti et al.
 * 2024, arXiv:2412.13423; `prepareHumanAdaptiveKnots`) and the carried arms'
 * nine joint angles each joined through them by the shared minimum-jerk trajectory
 * (Flash and Hogan 1985), so no read solves the arm's goal or its clearing
 * trajectory. A knot is accepted to the solver's own angular resolution
 * (`AutoMovieEngineRomTolerance`, degrees, the paper's criteria in absolute form), and no
 * stretch is knotted finer than the frame grid the display reads
 * (`AutoMovieMotionHumanArmTrajectory.STEP`).
 *
 * A knot's arm is the held angles where the carry has not left them (share 0),
 * the goal's own solution where it has arrived (share 1), and the carry's
 * blended, cleared arm between. A second whose share is 1 returns its posture
 * as it is, the goal for the display to fit; any other second writes the
 * trajectory's angles over the posture it is given and drops the carried arms'
 * goals.
 * Parameter body: The body.
 * Parameter stretches: The stretches the carry is read on, each its first and last
 * second, ascending and apart.
 * Parameter input: The carry's inputs at a second of a stretch.
 * Returns: The carried posture at a second, given that second's posture and
 * share.
 */
export function motionHumanArmJointTrajectory(
  body: IAutoMovieMotionHumanBody,
  stretches: readonly (readonly [number, number])[],
  input: (seconds: number) => motionHumanArmJointTrajectory.IInput,
): motionHumanArmJointTrajectory.Trajectory {
  const resolution: ReturnType<typeof prepareHumanPoseResolution> =
    prepareHumanPoseResolution();
  const kept: readonly (readonly [number, number])[] = stretches.filter(
    ([a, b]: readonly [number, number]): boolean => b > a,
  );
  const sides: readonly AutoMovieHumanSide[] =
    kept.length === 0 ? [] : input(kept[0]![0]).sides;
  const trajectories: readonly IStretch[] = kept.map(
    ([from, to]: readonly [number, number]): IStretch => ({
      from,
      to,
      knots: prepareHumanAdaptiveKnots({
        from,
        to,
        evaluate: (seconds: number): readonly number[] =>
          angles(body, input(seconds), sides, resolution),
        tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
        maxKnots:
          Math.ceil((to - from) / AutoMovieMotionHumanArmTrajectory.STEP) + 1,
      }),
    }),
  );
  return (
    seconds: number,
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture => {
    if (share >= 1 || trajectories.length === 0) return posture;
    // The stretch that holds the second, else the nearest one.
    const stretch: IStretch = trajectories.reduce(
      (best: IStretch, c: IStretch): IStretch =>
        distance(c, seconds) < distance(best, seconds) ? c : best,
    );
    const v: readonly number[] = stretch.knots.trajectory.position(
      Math.min(stretch.to, Math.max(stretch.from, seconds)),
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    sides.forEach((side: AutoMovieHumanSide, s: number): void => {
      armBones(side).forEach((bone: AutoMovieHumanoidBone, j: number): void => {
        const k: number = 9 * s + 3 * j;
        joints[bone] = [v[k]!, v[k + 1]!, v[k + 2]!];
      });
      delete limbs[`${side}Arm`];
    });
    return { ...posture, joints, limbs };
  };
}

/*
 * Companion types and the plan-side carrier of
 * motionHumanArmJointTrajectory.
 */
export namespace motionHumanArmJointTrajectory {
  /*
   * The carry's inputs at one second.
   */
  export interface IInput {
    /*
     * The posture, with the goals of the arms to carry.
     */
    posture: IAutoMovieMotionHumanPosture;

    /*
     * The arms to carry.
     */
    sides: readonly AutoMovieHumanSide[];

    /*
     * The held angles of each arm to carry.
     */
    held: Partial<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
    >;

    /*
     * How far each arm is from its held angles to its goal.
     */
    share: number;

    /*
     * The arrival's posture the clearing trajectory is planned against, if fixed.
     */
    planned?: IAutoMovieMotionHumanPosture;
  }

  /*
   * A prepared trajectory's reader.
   * Parameter seconds: The carry's second.
   * Parameter posture: That second's posture, with the carried arms' goals.
   * Parameter share: That second's share.
   * Returns: The carried posture.
   */
  export type Trajectory = (
    seconds: number,
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * A plan's joint-space carrier: a plan that carries its arms by
   * `AutoMovieMotionHumanArmCarry.carry` inside its posture carries them through
   * this instead, and its `prepare` solves the knot trajectory from the plan's own
   * posture over the stretches the law carries on: each knot is read through
   * the posture, whose carry there gives the knot its inputs. Before that every
   * carry is the joint-space carry of its second (`solved` false, and the law
   * gives its held angles); after it, the knot trajectory, which reads no held
   * angles.
   * Parameter body: The body.
   * Returns: The carrier.
   */
  export function carrier(body: IAutoMovieMotionHumanBody): ICarrier {
    let trajectory: Trajectory | undefined;
    let recorded: IInput | undefined;
    let recording: boolean = false;
    const out: ICarrier = {
      solved: false,
      carry: (
        seconds: number,
        input: IInput,
        resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
        projection?: Parameters<typeof resolveHumanPosture.seeded>[6],
      ): IAutoMovieMotionHumanPosture => {
        if (recording) {
          recorded = input;
          return input.posture;
        }
        return trajectory === undefined
          ? motionHumanArmJointCarry(
              body,
              input.posture,
              input.held,
              input.share,
              input.planned,
              resolution,
              projection,
            )
          : trajectory(seconds, input.posture, input.share);
      },
      prepare: (
        stretches: readonly (readonly [number, number])[],
        posture: (seconds: number) => IAutoMovieMotionHumanPosture,
      ): void => {
        // A knot's inputs, read through the plan's own posture at its second;
        // a second the posture does not carry at shows the arms as the
        // posture gives them, the carried arms those of its middle's carry.
        function probe(
          seconds: number,
        ): [IInput | undefined, IAutoMovieMotionHumanPosture] {
          recording = true;
          recorded = undefined;
          let shown: IAutoMovieMotionHumanPosture;
          try {
            shown = posture(seconds);
          } finally {
            recording = false;
          }
          return [recorded, shown];
        }
        const kept: (readonly [number, number])[] = stretches.filter(
          ([a, b]: readonly [number, number]): boolean => b > a,
        );
        const sides: readonly AutoMovieHumanSide[] =
          kept.length === 0
            ? []
            : (probe((kept[0]![0] + kept[0]![1]) / 2)[0]?.sides ?? []);
        function read(seconds: number): IInput {
          const [input, shown]: [
            IInput | undefined,
            IAutoMovieMotionHumanPosture,
          ] = probe(seconds);
          return input ?? { posture: shown, sides, held: {}, share: 1 };
        }
        trajectory = motionHumanArmJointTrajectory(body, stretches, read);
        out.solved = true;
      },
    };
    return out;
  }

  /*
   * A plan's joint-space carrier (`carrier`).
   */
  export interface ICarrier {
    /*
     * Whether the knot trajectory is solved: from then on a carry reads no held
     * angles, so the law need not give them.
     */
    solved: boolean;

    /*
     * The carried posture at a second: the knot trajectory once prepared, the
     * joint-space carry of the second before.
     * Parameter seconds: The plan's second.
     * Parameter input: The carry's inputs there.
     * Parameter resolution: Optional same-body FK source.
     * Parameter projection: Optional same-body ROM projector.
     * Returns: The posture.
     */
    carry(
      seconds: number,
      input: IInput,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      projection?: Parameters<typeof resolveHumanPosture.seeded>[6],
    ): IAutoMovieMotionHumanPosture;

    /*
     * Solve the knot trajectory from the plan's own posture over the stretches it
     * carries on.
     * Parameter stretches: The stretches, each its first and last second, ascending
     * and apart.
     * Parameter posture: The plan's posture, read at each knot.
     */
    prepare(
      stretches: readonly (readonly [number, number])[],
      posture: (seconds: number) => IAutoMovieMotionHumanPosture,
    ): void;
  }
}

/*
 * One stretch's knots.
 */
interface IStretch {
  /*
   * The stretch's first second.
   */
  from: number;

  /*
   * Its last second.
   */
  to: number;

  /*
   * Its adaptive knots and their trajectory.
   */
  knots: prepareHumanAdaptiveKnots.IKnots;
}

/*
 * How far a second lies outside a stretch; zero inside it.
 */
function distance(stretch: IStretch, seconds: number): number {
  return Math.max(0, stretch.from - seconds, seconds - stretch.to);
}

/*
 * An arm's three bones, shoulder to hand.
 */
function armBones(side: AutoMovieHumanSide): readonly AutoMovieHumanoidBone[] {
  return [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`];
}

/*
 * The carried arms' nine angles each at a second, side after side: held,
 * arrived or carried between; an arm the carry leaves keeps the posture's own.
 */
function angles(
  body: IAutoMovieMotionHumanBody,
  input: motionHumanArmJointTrajectory.IInput,
  sides: readonly AutoMovieHumanSide[],
  resolution: ReturnType<typeof prepareHumanPoseResolution>,
): number[] {
  const share: number = Math.min(1, Math.max(0, input.share));
  const pose: IAutoMoviePose | undefined =
    share >= 1
      ? resolveHumanPosture.seeded(
          body,
          input.posture,
          undefined,
          undefined,
          resolution,
        ).pose
      : undefined;
  const carried: IAutoMovieMotionHumanPosture =
    share >= 1
      ? input.posture
      : motionHumanArmJointCarry(
          body,
          input.posture,
          input.held,
          share,
          input.planned,
          resolution,
        );
  return sides.flatMap((side: AutoMovieHumanSide): number[] => {
    if (pose !== undefined) {
      const arm: IAutoMovieMotionHumanArmAngles.IAngles =
        AutoMovieMotionHumanArmAngles.angles(pose, side);
      return [...arm.upper, ...arm.lower, ...arm.hand];
    }
    const from: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
      input.held[side];
    return armBones(side).flatMap(
      (bone: AutoMovieHumanoidBone, j: number): number[] => [
        ...(carried.joints[bone] ??
          (from === undefined
            ? (input.posture.joints[bone] ?? [0, 0, 0])
            : [from.upper, from.lower, from.hand][j]!)),
      ],
    );
  });
}
