import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactFreedomAcross } from "../../internal/contact-freedom/humanContactFreedomAcross";
import { humanContactFreedomUnresolved } from "../../internal/contact-freedom/humanContactFreedomUnresolved";
import { prepareHumanContactFreedomCone } from "../../internal/contact-freedom/prepareHumanContactFreedomCone";
import { prepareHumanContactFreedomTwisted } from "../../internal/contact-freedom/prepareHumanContactFreedomTwisted";

/**
 * The asked rotation turned by the hand's free turns: what the hand's swing
 * is read against. A free twist about an axis is the hand's turn off the
 * asked rotation, `conj(asked) hand`, projected on the axis with its scalar
 * part and normalised (swing–twist decomposition, Dobrowolski 2015,
 * "Swing-twist decomposition in Clifford algebra", arXiv:1506.05481), the
 * twist that leaves the least angle between the two; a bounded twist is
 * clamped to its bounds. A hook takes its twist about the bar, then its
 * bounded diagonal about the palm's normal. The axes are in the hand's
 * frame, so a turned rotation is `asked twist`.
 * Parameter freedom: The contact's freedom; the whole frame held when absent.
 * Returns: The reader of the rotation the hand's turn is read against, at the
 * site's asked world rotation and the hand's world rotation.
 */
export function prepareHumanContactFreedomHeld(
  freedom: IAutoMovieMotionContactFreedom | undefined,
): Turned {
  if (freedom === undefined)
    return (asked: IAutoMovieQuaternion): IAutoMovieQuaternion => asked;
  switch (freedom.type) {
    case "fixed":
      return (asked: IAutoMovieQuaternion): IAutoMovieQuaternion => asked;
    case "sphere": {
      const twisted: Turned = prepareHumanContactFreedomTwisted(
        freedom.normal,
        undefined,
      );
      if (freedom.round === undefined) return twisted;
      const swung: Turned = prepareSwung(freedom.normal, freedom.round.band);
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => twisted(swung(asked, hand), hand);
    }
    case "cylinder":
      return prepareHumanContactFreedomTwisted(freedom.axis, undefined);
    case "slab":
      return prepareHumanContactFreedomTwisted(freedom.normal, freedom.turn);
    case "hook": {
      const round: Turned = prepareHumanContactFreedomTwisted(
        freedom.axis,
        undefined,
      );
      const diagonal: Turned = prepareHumanContactFreedomTwisted(
        freedom.across,
        { from: -freedom.diagonal, to: freedom.diagonal },
      );
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => diagonal(round(asked, hand), hand);
    }
    case "ring": {
      // Round the ring's axis within the arc, then the roll about the rim.
      const round: Turned = prepareHumanContactFreedomTwisted(
        freedom.axis,
        freedom.arc,
      );
      const roll: Turned = prepareHumanContactFreedomTwisted(
        tangent(freedom),
        undefined,
      );
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => roll(round(asked, hand), hand);
    }
    case "path":
      return (): IAutoMovieQuaternion => {
        throw humanContactFreedomUnresolved();
      };
    case "cone": {
      // The line swung into the cone toward the hand's, then its free turn.
      const between: Turned = prepareBetween(
        freedom.axis,
        freedom.from,
        freedom.to,
      );
      const twisted: Turned = prepareHumanContactFreedomTwisted(
        freedom.axis,
        undefined,
      );
      return (
        asked: IAutoMovieQuaternion,
        hand: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => twisted(between(asked, hand), hand);
    }
  }
}

/**
 * A rotation read at the site's asked rotation and the hand's.
 */
type Turned = (
  asked: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
) => IAutoMovieQuaternion;

/**
 * The asked rotation swung, on the shortest arc, so its view of a hand-frame
 * direction turns toward the hand's, no further than a bound, degrees.
 */
function prepareSwung(direction: IAutoMovieVector3, bound: number): Turned {
  const cone: ReturnType<typeof prepareHumanContactFreedomCone> =
    prepareHumanContactFreedomCone(bound);
  return (
    asked: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    const from: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      direction,
    );
    const to: IAutoMovieVector3 = cone(
      from,
      AutoMovieEngineQuaternion.rotateVector(hand, direction),
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
    const sine: number = AutoMovieEngineVector3.length(axis);
    if (sine < 1e-12) return asked;
    const angle: number =
      (Math.atan2(sine, AutoMovieEngineVector3.dot(from, to)) * 180) / Math.PI;
    return AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.scale(axis, 1 / sine),
      )(angle),
      asked,
    );
  };
}

/**
 * A ring's rim tangent in the hand's frame: across the axis and the
 * direction to the centre.
 */
function tangent(
  freedom: IAutoMovieMotionContactFreedomRing,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(freedom.axis, freedom.inward),
  );
}

/**
 * The asked rotation swung on the shortest arc so its view of a hand-frame
 * line turns toward the hand's, the angle between the swung and the asked
 * view brought within [from, to] degrees. Where the hand's view coincides
 * with the asked one and a least angle is asked, the line swings about the
 * first direction across it, so the result is still a function of its
 * inputs alone.
 */
function prepareBetween(
  line: IAutoMovieVector3,
  from: number,
  to: number,
): Turned {
  const [across]: [IAutoMovieVector3, IAutoMovieVector3] =
    humanContactFreedomAcross(line);
  return (
    asked: IAutoMovieQuaternion,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      asked,
      line,
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      line,
    );
    const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      centre,
      toward,
    );
    const sine: number = AutoMovieEngineVector3.length(cross);
    const angle: number =
      (Math.atan2(sine, AutoMovieEngineVector3.dot(centre, toward)) * 180) /
      Math.PI;
    const clamped: number = Math.min(to, Math.max(from, angle));
    if (clamped === 0) return asked;
    const axis: IAutoMovieVector3 =
      sine < 1e-12
        ? AutoMovieEngineQuaternion.rotateVector(asked, across)
        : AutoMovieEngineVector3.scale(cross, 1 / sine);
    return AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle(axis)(clamped),
      asked,
    );
  };
}
