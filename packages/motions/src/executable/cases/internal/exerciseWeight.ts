import { AutoMovieArchetypeBarbell, AutoMovieArchetypeDumbbell } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import type { IExerciseLoad } from "../../../internal/exercise/IExerciseLoad";
import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";
import { exerciseSeen } from "./exerciseSeen";
import { socialActCase } from "./socialActCase";

const { SIDES, UP } = exerciseSeen;

/** Real weights, how they come into the hands and what shows that they stay there. */
export namespace exerciseWeight {
  /** The barbell of a case in both hands. */
  export const BAR: IExerciseLoad.IBothHands = { prop: "bar", grips: { left: "gripLeft", right: "gripRight" } };

  /** One dumbbell in each hand. */
  export const PAIR: IExerciseLoad.IEachHand = { props: { left: "dumbbellLeft", right: "dumbbellRight" } };

  /** A 60 kg barbell with full discs that waits at the height of the hips. */
  export function barbell(grip: number = 0.6): IAutoMovieMotionPerformance.IProp {
    return socialActCase.loose("bar", AutoMovieArchetypeBarbell.create({
      location: here(), id: "bar", kind: "mens", grip, hand: 0.1, load: 20, disc: 0.45, stack: 0.065,
    }, 1), socialActCase.at(0, 0.9, 0.28));
  }

  /** The performer takes the barbell with one hand and then the other. */
  export const TAKEN: readonly IAutoMovieMotionHumanPlay[] = SIDES.map((hand) =>
    AutoMovieMotionHumanHandling.pickUp({ prop: "bar", handle: BAR.grips[hand], hand, lift: 0, reach: 0.45 }));

  /** A dumbbell held from the first second. */
  export function dumbbell(hand: AutoMovieHumanSide, mass: number = 6): IAutoMovieMotionPerformance.IProp {
    const id: string = PAIR.props[hand];
    return socialActCase.inHand(id, AutoMovieArchetypeDumbbell.create({
      location: here(), id, kind: "fixed", handle: 0.13, diameter: 0.034, squat: 0.9, mass,
    }, 1), hand, "grip");
  }

  /** Where a hand holds the barbell. */
  export function grip(side: AutoMovieHumanSide): IMotionFeaturePoint {
    return { type: "site", prop: BAR.prop, site: BAR.grips[side] };
  }

  /** Both hands keep to the barbell and the barbell stays level. */
  export function kept(during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] {
    return [
      ...SIDES.map((side): IMotionFeaturePromise =>
        ({ type: "meet", a: { type: "socket", socket: sided("grip", side) }, b: grip(side), during })),
      { type: "past", point: grip("left"), of: grip("right"), along: UP, during, minimum: -0.02, maximum: 0.02 },
    ];
  }

  /** Each hand keeps its dumbbell. */
  export function carried(during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] {
    return SIDES.map((side) => ({
      type: "meet", a: { type: "socket", socket: sided("grip", side) },
      b: { type: "site", prop: PAIR.props[side], site: "grip" }, during,
    }));
  }

  /** The barbell lies as high as its discs hold it on the floor. */
  export function onFloor(instants: readonly IMotionFeatureCase.Instant[]): readonly IMotionFeaturePromise[] {
    return SIDES.map((side) => ({
      type: "past", point: grip(side), of: { type: "world", point: { x: 0, y: DISC_RADIUS, z: 0 } }, along: UP,
      during: exerciseSeen.at(...instants), minimum: -0.03, maximum: 0.03,
    }));
  }

  /** Half of a full disc, metres. */
  const DISC_RADIUS = 0.225;
}
