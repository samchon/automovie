import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareStandingLegs } from "../../foot-support/prepareStandingLegs";

/**
 * Prepare the two feet drawn beneath a seated body before rising. Each foot has
 * its original fixed swing interval, minimum-jerk travel and sine clearance;
 * the current root still determines its planted leg goal.
 * Parameter props: Fixed entry/drawn ankles in world metres, swing seconds,
 * positive draw seconds, lift metres and the standing law's leg builder.
 * Returns: Fresh leg goals at a root and second, with swinging feet unplanted.
 */
export function prepareRiseFeet(
  props: IPrepareRiseFeetProps,
): (
  root: IAutoMovieVector3,
  t: number,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  /**
   * Prepare one original foot swing together with its planted endpoint rule.
   */
  function prepareFoot(side: AutoMovieHumanSide): (t: number) => IFootAtResult {
    const swing: readonly [number, number] | undefined = props.swings[side];
    const entry: IAutoMovieVector3 = props.feet[side];
    const drawn: IAutoMovieVector3 = props.drawn[side];
    const line: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(entry, drawn);
    return (t: number): IFootAtResult => {
      if (swing === undefined || t <= swing[0])
        return { ankle: entry, planted: true };
      if (t >= swing[1]) return { ankle: drawn, planted: true };
      const u: number = (t - swing[0]) / props.draw;
      const ankle: IAutoMovieVector3 = line(share(u));

      // This interpolation vector belongs only to this foot read.
      ankle.y = ankle.y + props.lift * Math.sin(Math.PI * u);
      return { ankle, planted: false };
    };
  }
  const leftFoot: (t: number) => IFootAtResult = prepareFoot("left");
  const rightFoot: (t: number) => IFootAtResult = prepareFoot("right");
  return (
    root: IAutoMovieVector3,
    t: number,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const left: IFootAtResult = leftFoot(t);
    const right: IFootAtResult = rightFoot(t);
    const legs: IAutoMovieMotionHumanPosture["limbs"] = props.legged(root, {
      left: left.ankle,
      right: right.ankle,
    });
    return {
      ...legs,
      ...(left.planted ? {} : { leftLeg: { ...legs.leftLeg!, planted: false } }),
      ...(right.planted
        ? {}
        : { rightLeg: { ...legs.rightLeg!, planted: false } }),
    };
  };
}

/**
 * The record of `IFootAtResult`'s site.
 */
type IFootAtResult = { ankle: IAutoMovieVector3; planted: boolean };

/**
 * The record of `IPrepareRiseFeetProps`'s site.
 */
type IPrepareRiseFeetProps = {
  /**
   * The entry's ankle points, world metres.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * The ankles drawn beneath the pelvis, world metres.
   */
  drawn: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Liftoff/touchdown seconds of each moving foot; absent feet stay planted.
   */
  swings: Partial<Record<AutoMovieHumanSide, readonly [number, number]>>;

  /**
   * Positive seconds of each swing.
   */
  draw: number;

  /**
   * The sine clearance's height, metres.
   */
  lift: number;

  /**
   * Fixed-yaw standing geometry with current-root knee goals.
   */
  legged: ReturnType<ReturnType<typeof prepareStandingLegs>>;
};
