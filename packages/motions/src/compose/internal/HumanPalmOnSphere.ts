import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * A palm laid on a sphere (a ball the hand pushes, presses or catches): the
 * contact point anywhere on the sphere's surface within a band about the
 * law's preferred one, the palm's normal the sphere's normal there, so the
 * palm presses the ball through its centre wherever it lies, and the fingers
 * carried round with it. The law states only its preferred place; the arm
 * planner chooses within the band (`IAutoMovieHumanLimbGoal.family`).
 *
 * The sphere is read from the place: its surface passes through the place's
 * point and its centre lies a radius along the place's facing, the hand
 * surface's normal into the ball. The contact point moves by two turns of
 * its direction from the centre, about two axes square to it: by default the
 * first across the fingers (the contact rolls toward or away from the
 * fingertips) and the second along them (the contact rolls to the hand's
 * sides), or about the axes a law names. Each turn's band runs both ways to
 * the turn at which the palm, a half breadth either side of its centre
 * (`HumanHand.halfBreadth`), still covers the law's preferred
 * point: sin(band) = e / r. It is resolved to the turn that moves the
 * contact the model's millimetre (`HumanArmTrajectoryTerms.TOLERANCE`) over
 * the sphere's radius.
 */
export namespace HumanPalmOnSphere {
  /*
   * A hand place: its surface point, its facing into the touched surface and
   * its fingers' direction.
   */
  export interface IPlace {
    point: IAutoMovieVector3;
    facing: IAutoMovieVector3;
    forward: IAutoMovieVector3;
  }

  /*
   * The two turns of the contact's direction a law names, unit world axes
   * square to the preferred direction; the default's when absent.
   */
  export interface IAxes {
    first: IAutoMovieVector3;
    second: IAutoMovieVector3;
  }

  /*
   * The contact's two turns as family axes, degrees, each both ways to the
   * palm's covering band.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter radius: The sphere's radius, metres.
   * Returns: The two axes, or none for a hand without a solid to measure.
   */
  export function axes(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    radius: number,
  ): IAutoMovieHumanLimbGoalAxisRange[] {
    const half: number | undefined = HumanHand.halfBreadth(
      body,
      side,
    );
    if (half === undefined) return [];
    const band: number = (Math.asin(Math.min(1, half / radius)) * 180) / Math.PI;
    const resolution: number = resolutionOf(radius);
    return [
      { from: 0, to: band, resolution, unit: "deg", symmetric: true },
      { from: 0, to: band, resolution, unit: "deg", symmetric: true },
    ];
  }

  /*
   * The turn, degrees, that moves a contact on a sphere the model's
   * millimetre.
   * Parameter radius: The sphere's radius, metres.
   * Returns: The resolution, degrees.
   */
  export function resolutionOf(radius: number): number {
    return (HumanArmTrajectoryTerms.TOLERANCE / 1000 / radius) * (180 / Math.PI);
  }

  /*
   * The place moved round the sphere by two turns of its contact direction.
   * Parameter at: The law's preferred place.
   * Parameter radius: The sphere's radius, metres.
   * Parameter first: The first turn, degrees.
   * Parameter second: The second turn, degrees.
   * Parameter named: The turns' axes a law names; across and along the
   * fingers when absent.
   * Returns: The place: its point on the sphere, its facing the sphere's
   * inward normal there, and its fingers carried by the same turn.
   */
  export function place(
    at: IPlace,
    radius: number,
    first: number,
    second: number,
    named?: IAxes,
  ): IPlace {
    if (first === 0 && second === 0) return at;
    const facing: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      at.facing,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      at.point,
      AutoMovieEngineVector3.scale(facing, radius),
    );
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      facing,
      -1,
    );
    const turns: IAxes = named ?? defaults(outward, at.forward);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.fromAxisAngle(turns.second, second),
      AutoMovieEngineQuaternion.fromAxisAngle(turns.first, first),
    );
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      turn,
      outward,
    );
    return {
      point: AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(direction, radius),
      ),
      facing: AutoMovieEngineVector3.scale(direction, -1),
      forward: AutoMovieEngineQuaternion.rotateVector(turn, at.forward),
    };
  }

  /*
   * The default turns of a contact direction: across the fingers, then along
   * them, each square to the direction.
   */
  function defaults(
    outward: IAutoMovieVector3,
    forward: IAutoMovieVector3,
  ): IAxes {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        forward,
        AutoMovieEngineVector3.scale(
          outward,
          AutoMovieEngineVector3.dot(forward, outward),
        ),
      ),
    );
    return {
      first: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(outward, along),
      ),
      second: along,
    };
  }
}
