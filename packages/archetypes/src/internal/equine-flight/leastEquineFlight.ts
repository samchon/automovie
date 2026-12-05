import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { prepareQuadrupedRestFloor } from "../quadruped-footing/prepareQuadrupedRestFloor";
import type { IEquineJumpCandidate } from "./IEquineJumpCandidate";
import type { IEquineJumpRequest } from "./IEquineJumpRequest";
import type { IEquineJumpTrial } from "./IEquineJumpTrial";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";
import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";
import { EQUINE_PITCH_TURN } from "../equine-body-placement/EQUINE_PITCH_TURN";

/**
 * The least flight that lifts a candidate takeoff's displayed body over every
 * obstacle by the clearance, as the trunk's plan flies it (`EquinePitch`): a
 * closed-form bound with the trunk level, then a bisection with its turn.
 * Parameter request: The admitted jump.
 * Parameter plan: The trajectory plan.
 * Parameter unflown: The candidate's trial assembly without a hold, whose clock
 * gives its contact seconds.
 * Parameter candidate: The candidate's event phases.
 * Parameter midair: The displayed model at the middle of a flight, where the
 * trunk is level and the limbs tucked.
 * Parameter centre: The body's rest centre of mass, model metres.
 * Parameter landed: The unheld ride's displayed parts and placement at its first
 * fore landing, read when the jump has a gap.
 * Parameter shift: Film seconds the approach's stride adjustment moves the takeoff
 * and every later event, positive later.
 * Returns: Seconds from final hind liftoff to first fore landing, or undefined
 * when the body is over an obstacle before the push-off begins, the speed is
 * not constant through the jump, or the landing falls past the leg.
 */
export function leastEquineFlight(
  request: IEquineJumpRequest,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  unflown: IEquineJumpTrial,
  candidate: IEquineJumpCandidate,
  midair: IEquineObstacleSample,
  centre: IAutoMovieVector3,
  landed: IEquineObstacleSample | undefined,
  shift: number,
): number | undefined {
  function at(phase: number): number {
    return unflown.strides.secondsAt(phase);
  }
  const lift: number = at(candidate.takeoff) + shift;
  const touch: number = at(candidate.landing) + shift;
  const push: number = at(candidate.takeoff) - at(candidate.push);
  const absorb: number = at(candidate.absorb) - at(candidate.landing);
  const state: AutoMovieArchetypeTrajectory.IState = plan.at(lift);
  const u: number = state.speed;
  if (
    u <= 0 ||
    plan.at(at(candidate.approach)).speed !== u ||
    plan.at(at(candidate.recovery) + shift).speed !== u
  )
    return undefined;
  const limits: ILimit[] = [];
  let launch: number = 0;
  for (const part of midair.parts) {
    if (
      part.geometry.type === "primitive"
        ? part.geometry.shape.type === "plane"
        : midair.cells?.get(part.id)?.geometry !== part.geometry
    )
      continue;
    const floor: (transform: IAutoMovieTransform | null) => number =
      prepareQuadrupedRestFloor(part, midair.cells);
    const low: number = floor(part.transform);
    const [, , rearmost, negatedForemost]: readonly number[] = SIDES.map(
      (rotation: IAutoMovieQuaternion): number =>
        floor(
          AutoMovieArchetypeFrame.compose(
            {
              rotation,
              translation: { x: 0, y: 0, z: 0 },
              scale: AutoMovieArchetypeFrame.UNIT,
            },
            part.transform!,
          ),
        ),
    );
    for (const obstacle of request.obstacles) {
      const need: number = obstacle.top + request.clearance - low;
      // The root overlaps the obstacle from its start less the part's foremost model Z to its end less the rearmost.
      const ends: readonly number[] = [
        obstacle.from + negatedForemost!,
        obstacle.to - rearmost!,
      ].map((end: number): number => (end - state.distance) / u);
      // A part may already be over the obstacle while the hinds push, as a head held high over a fence is; over it before the push-off begins, the body has not jumped it.
      if (!ends.every((tau: number): boolean => tau > -push)) return undefined;
      for (const tau of ends)
        if (need > 0 && tau > 0)
          launch = Math.max(
            launch,
            (need + (AutoMovieEngineGravity.STANDARD * tau * tau) / 2) /
              (push / 2 + tau),
          );
      limits.push({
        need,
        up: low - centre.y,
        ahead: part.transform!.translation.z - centre.z,
        first: Math.min(...ends),
        last: Math.max(...ends),
      });
    }
  }
  const b: number = AutoMovieEngineGravity.STANDARD * absorb - 2 * launch;
  const level: number =
    (-b +
      Math.sqrt(
        b * b + 4 * AutoMovieEngineGravity.STANDARD * launch * (push + absorb),
      )) /
    (2 * AutoMovieEngineGravity.STANDARD);

  // The trunk's turn lifts the forehand early and the hindquarters late; the least flight that clears with it lies between the unheld one and the level bound.
  function clears(flight: number): boolean {
    const speed: number =
      (AutoMovieEngineGravity.STANDARD * flight * (flight + absorb)) /
      (2 * flight + push + absorb);
    return limits.every((limit: ILimit): boolean =>
      [limit.first, (limit.first + limit.last) / 2, limit.last].every(
        (tau: number): boolean => {
          // In the push-off the centre rises at constant acceleration and the trunk turns up toward its takeoff angle; in the flight, the parabola and the constant turn.
          const pushed: number = (push + tau) / push;
          const angle: number =
            tau < 0
              ? EQUINE_PITCH_TURN * (flight / 2) * pushed * pushed
              : EQUINE_PITCH_TURN * (flight / 2 - tau);
          return (
            (tau < 0
              ? (speed * push * pushed * pushed) / 2
              : speed * (push / 2 + tau) -
                (AutoMovieEngineGravity.STANDARD * tau * tau) / 2) +
              limit.up * (Math.cos(angle) - 1) +
              limit.ahead * Math.sin(angle) >=
            limit.need
          );
        },
      ),
    );
  }
  let short: number = touch - lift;
  let least: number = Math.max(short, level);
  if (clears(short)) least = short;
  else if (clears(least))
    for (let step: number = 0; step < 40; step++) {
      const middle: number = (short + least) / 2;
      if (clears(middle)) least = middle;
      else short = middle;
    }

  // A gap is also crossed by the landing fore, which lands, the hold's distance later, past its far edge by the clearance.
  const gaps: readonly IEquineObstacleObstacle[] = request.obstacles.filter(
    (obstacle: IEquineObstacleObstacle): boolean => obstacle.top === 0,
  );
  if (gaps.length > 0 && landed !== undefined) {
    const hoof: IAutoMovieModelPart = landed.parts.find(
      (part: IAutoMovieModelPart): boolean =>
        part.id ===
        AutoMovieArchetypeQuadrupedBody.BONES[candidate.moved[1]!.limb][3],
    )!;
    const foothold: number =
      plan.at(touch).distance +
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          AutoMovieArchetypeFrame.compose(landed.placement, hoof.transform!)
            .translation,
          landed.placement.translation,
        ),
        AutoMovieEngineQuaternion.rotateVector(landed.placement.rotation, {
          x: 0,
          y: 0,
          z: 1,
        }),
      );
    for (const gap of gaps)
      least = Math.max(
        least,
        touch - lift + (gap.to + request.clearance - foothold) / u,
      );
  }

  // After the hold every later event moves on by the held seconds at the same speed.
  const recovery: number =
    plan.at(at(candidate.recovery) + shift).distance +
    u * (least - (touch - lift));
  return recovery <= request.end && plan.at(plan.when(recovery)).speed === u
    ? least
    : undefined;
}

/**
 * Rotations whose lowest Y reads a part's least X, greatest X, least Z and
 * greatest Z.
 */
const SIDES: readonly IAutoMovieQuaternion[] = [
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
];

/**
 * One part's clearance over one obstacle: its need, its lowest point from the
 * centre of mass and its window after takeoff.
 */
interface ILimit {
  /**
   * Metres the part's lowest point must rise.
   */
  need: number;
  /**
   * Height of that point above the centre of mass, metres.
   */
  up: number;
  /**
   * Fore-aft position of the part ahead of the centre of mass, metres.
   */
  ahead: number;
  /**
   * Seconds after takeoff the part reaches the obstacle.
   */
  first: number;
  /**
   * Seconds after takeoff the part leaves it.
   */
  last: number;
}
