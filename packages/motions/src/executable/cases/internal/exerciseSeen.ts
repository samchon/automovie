import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePoint } from "../feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/** What an observer sees of an exercise, in the terms its teachers use. */
export namespace exerciseSeen {
  type Instant = IMotionFeatureCase.Instant;

  export const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
  export const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  export const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  export const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

  /** The way out to one side of a performer who faces +Z. */
  export function outward(side: AutoMovieHumanSide): IAutoMovieVector3 {
    return { x: side === "left" ? 1 : -1, y: 0, z: 0 };
  }

  /** One exercise of one person who stands at the origin and faces +Z. */
  export function play(
    name: string,
    action: IAutoMovieMotionHumanPlay,
    promises: readonly IMotionFeaturePromise[],
    stage: {
      props?: IAutoMovieMotionPerformance.IProp[];
      /** How the person gets to where the set begins; the stand when absent. */
      before?: readonly IAutoMovieMotionHumanPlay[];
    } = {},
  ): IMotionFeatureCase {
    return {
      name, location: here(), performers: [{ subject: "a", body: "m-average" }],
      ...(stage.props === undefined ? {} : { props: stage.props }),
      composition: (stage.before ?? []).reduce(
        (chain, act, i) => chain.play({ id: `before${i + 1}`, location: here(), ...act }),
        AutoMovieMotionHumanChain.subject("a", here()),
      ).play({ id: "exercise", location: here(), ...action }),
      promises,
    };
  }

  export function spot(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
    return { type: "region", region };
  }

  export function sole(side: AutoMovieHumanSide): IMotionFeaturePoint {
    return { type: "socket", socket: sided("sole", side) };
  }

  export function joint(bone: AutoMovieHumanoidBone): IMotionFeaturePoint {
    return { type: "joint", bone };
  }

  export function at(...instants: readonly Instant[]): IMotionFeatureCase.IAt {
    return { type: "at", instants };
  }

  export function through(from: Instant, to: Instant): IMotionFeatureCase.IBetween {
    return { type: "between", from, to };
  }

  /** A joint's angle between two bounds, degrees. */
  export function bent(
    bone: AutoMovieHumanoidBone, instants: readonly Instant[], minimum: number, maximum: number,
  ): IMotionFeaturePromise {
    return { type: "bend", bone, axis: "flexion", during: at(...instants), minimum, maximum };
  }

  /**
   * The line between two points lies level, within the sine of 15 degrees, whatever the
   * length of the limb or the trunk between them.
   */
  export function level(from: IMotionFeaturePoint, to: IMotionFeaturePoint, instants: readonly Instant[]): IMotionFeaturePromise {
    return { type: "past", point: to, of: from, along: UP, as: "share", during: at(...instants), minimum: -0.26, maximum: 0.26 };
  }

  /** The thigh lies level. */
  export function levelThigh(side: AutoMovieHumanSide, instants: readonly Instant[]): IMotionFeaturePromise {
    return level(joint(`${side}UpperLeg`), joint(`${side}LowerLeg`), instants);
  }

  /** One point lies past another along a direction by at least some metres. */
  export function past(
    point: IMotionFeaturePoint, of: IMotionFeaturePoint, along: IAutoMovieVector3,
    instants: readonly Instant[], minimum: number, maximum?: number,
  ): IMotionFeaturePromise {
    return {
      type: "past", point, of, along, during: at(...instants), minimum,
      ...(maximum === undefined ? {} : { maximum }),
    };
  }

  /** A point rises between two instants; it falls below 0. */
  export function rises(
    point: IMotionFeaturePoint, from: Instant, to: Instant, minimum: number, maximum?: number,
  ): IMotionFeaturePromise {
    return {
      type: "travel", measure: "height", point, from, to, minimum,
      ...(maximum === undefined ? {} : { maximum }),
    };
  }

  /** A point stays where it is. */
  export function still(point: IMotionFeaturePoint, from: Instant, to: Instant, maximum: number = 0.03): IMotionFeaturePromise {
    return { type: "travel", point, from, to, maximum };
  }

  /** A foot bears, or does not. */
  export function foot(side: AutoMovieHumanSide, open: boolean, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
    return { type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", open, during };
  }

  /** The hips. */
  export const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };

  /** The line from the hips to the head stands within some degrees of plumb. */
  export function upright(instants: readonly Instant[], within: number): IMotionFeaturePromise {
    return {
      type: "past", point: joint("head"), of: HIPS, along: UP, as: "share", during: at(...instants),
      minimum: Math.cos((within * Math.PI) / 180),
    };
  }

  /** The events come in this order. */
  export function order(...instants: readonly Instant[]): IMotionFeaturePromise {
    return { type: "order", instants };
  }

  /** One part of a repetition takes the seconds it was given, within a frame of the film. */
  export function lasts(from: Instant, to: Instant, seconds: number): IMotionFeaturePromise {
    return { type: "last", from, to, minimum: seconds - FRAME, maximum: seconds + FRAME };
  }

  /** Halfway between two instants. */
  export function between(from: Instant, to: Instant): Instant {
    return { type: "share", from, to, share: 0.5 };
  }

  /** The parts of a body, such as both feet, are clear of the floor by more than some metres. */
  export function clear(bones: readonly AutoMovieHumanoidBone[], instants: readonly Instant[], minimum: number = 0): IMotionFeaturePromise {
    return { type: "height", bones, during: at(...instants), minimum };
  }

  /** A frame of the film, seconds. */
  const FRAME: number = 1 / 24;
}
