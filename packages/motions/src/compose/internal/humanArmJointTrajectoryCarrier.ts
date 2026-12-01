import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { motionHumanArmJointCarry } from "./motionHumanArmJointCarry";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";
import type { HumanArmJointTrajectoryReader } from "./HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryCarrier } from "./IHumanArmJointTrajectoryCarrier";
import { motionHumanArmJointTrajectory } from "./motionHumanArmJointTrajectory";

/*
 * A plan's joint-space carrier: a plan that carries its arms by
 * `motionHumanArmJointCarry` inside its posture carries them through
 * this instead, and its `prepare` solves the knot trajectory from the plan's own
 * posture over the stretches the law carries on: each knot is read through
 * the posture, whose carry there gives the knot its inputs. Before that every
 * carry is the joint-space carry of its second (`solved` false, and the law
 * gives its held angles); after it, the knot trajectory, which reads no held
 * angles.
 * Parameter body: The body.
 * Returns: The carrier.
 */
export function humanArmJointTrajectoryCarrier(body: IAutoMovieMotionHumanBody): IHumanArmJointTrajectoryCarrier {
  let trajectory: HumanArmJointTrajectoryReader | undefined;
  let recorded: IHumanArmJointTrajectoryInput | undefined;
  let recording: boolean = false;
  const out: IHumanArmJointTrajectoryCarrier = {
    solved: false,
    carry: (
      seconds: number,
      input: IHumanArmJointTrajectoryInput,
      resolution?: IAutoMoviePoseResolution.ISource,
      projection?: IAutoMovieMotionHumanPosture.Projection,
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
      ): [IHumanArmJointTrajectoryInput | undefined, IAutoMovieMotionHumanPosture] {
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
      function read(seconds: number): IHumanArmJointTrajectoryInput {
        const [input, shown]: [
          IHumanArmJointTrajectoryInput | undefined,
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
