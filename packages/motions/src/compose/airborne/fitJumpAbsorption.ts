import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import { prepareJumpGroundPosture } from "./jumpGroundPosture";
import { prepareJumpState } from "./jumpState";
import { AutoMovieMotionHumanAuditLimits } from "../../audit/internal/AutoMovieMotionHumanAuditLimits";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareJumpPath } from "./jumpPath";
import type { IJumpLandingLanding } from "./jumpLanding";
import type { IJumpStateState } from "./jumpState";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/*
 * Fit a rotating floor landing's absorption to its planted soles.
 *
 * The incoming downward speed can drive the knee and ankle through more flexion
 * than a flat sole allows. Test the authored trajectory and find a shallower
 * supported endpoint when needed. If the incoming speed makes even the shallow
 * trajectory dip too far, test stronger braking at impact with the same incoming
 * velocity, duration and footprint frame.
 * Parameter body: The jumping body used for ground fitting.
 * Parameter landing: The unchanged footprints and nominal world-root endpoints.
 * Parameter velocity: The ballistic world velocity at touchdown, metres per second.
 * Parameter end: The absorption phase's end, seconds since touchdown.
 * Parameter demand: The current lowered posture's reader at a time since
 * touchdown, of a candidate world root.
 * Returns: The tested absorption endpoint and its initial vertical
 * acceleration.
 */
export function prepareFitJumpAbsorption(
  body: IAutoMovieMotionHumanBody,
  landing: IJumpLandingLanding,
  velocity: IAutoMovieVector3,
  end: number,
  demand: (
    t: number,
  ) => (root: IAutoMovieVector3) => IAutoMovieMotionHumanPosture,
): IFitJumpAbsorptionPath {
  const limit: number = AutoMovieMotionHumanAuditLimits.jump;
  const { absorbed, stood }: IJumpLandingLanding = landing;
  const span: number = stood.y - absorbed.y;
  const authored: IFitJumpAbsorptionPath = { root: absorbed, acceleration: 0 };
  if (span <= 0 || end <= 0) return authored;
  const state: ReturnType<typeof prepareJumpState> = prepareJumpState(body);
  const ground: ReturnType<typeof prepareJumpGroundPosture> =
    prepareJumpGroundPosture(body, "landing");
  const bones: IHumanPoseBones = preparePoseBones(body, [
    "leftFoot",
    "leftToes",
    "rightFoot",
    "rightToes",
  ]);
  const leftTargets: IAutoMovieVector3[] = HUMAN_FOOT_SOCKETS.map(
    (point): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        landing.feet.left.ankle,
        AutoMovieEngineQuaternion.rotateVector(
          landing.feet.left.rotation,
          humanFootOffset(body, "left", point),
        ),
      ),
  );
  const rightTargets: IAutoMovieVector3[] = HUMAN_FOOT_SOCKETS.map(
    (point): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        landing.feet.right.ankle,
        AutoMovieEngineQuaternion.rotateVector(
          landing.feet.right.rotation,
          humanFootOffset(body, "right", point),
        ),
      ),
  );
  const times: number[] = AutoMovieMotionHumanSignature.times(0, end).filter(
    (t: number): boolean => t < end,
  );
  times.push(end);
  const demands: ((
    root: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanPosture)[] = times.map(demand);

  /*
   * Maximum sampled sole residual minus the existing metre budget, of one
   * acceleration, at a depth.
   */
  function prepareExcess(acceleration: number): (depth: number) => number {
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const braked: IAutoMovieVector3 = { x: 0, y: acceleration, z: 0 };
    return (depth: number): number => {
      const path: (t: number) => IAutoMovieVector3 = prepareJumpPath(
        landing.touched,
        velocity,
        { ...absorbed, y: stood.y - depth },
        still,
        end,
        braked,
      );
      let miss: number = 0;
      for (let k: number = 0; k < times.length; ++k) {
        const posed: IJumpStateState = state(
          ground(demands[k]!(path(times[k]!))),
        );
        const placed: ReturnType<typeof bones> = bones(posed.pose);
        miss = missed(miss, humanFootSockets(body, placed, "left"), leftTargets);
        miss = missed(
          miss,
          humanFootSockets(body, placed, "right"),
          rightTargets,
        );
      }
      return miss - limit;
    };
  }
  /*
   * At one acceleration, return the deepest verified endpoint in the bracket.
   */
  function fit(acceleration: number): IFitJumpAbsorptionPath | undefined {
    const excess: (depth: number) => number = prepareExcess(acceleration);
    const deep: number = excess(span);
    if (deep <= 0) return { root: absorbed, acceleration };
    const shallow: number = excess(0);
    if (shallow > 0) return undefined;

    const depth: number = AutoMovieEngineMath.bracketedCrossing({
      f: excess,
      past: (value: number): boolean => value > 0,
      low: 0,
      high: span,
      known: { low: shallow, high: deep },
      tolerance: limit,
    }).low;
    return { root: { ...absorbed, y: stood.y - depth }, acceleration };
  }
  const preferred: IFitJumpAbsorptionPath | undefined = fit(0);
  if (preferred !== undefined || velocity.y >= 0) return preferred ?? authored;

  // A quintic's acceleration weight at mid-absorption is one tenth of
  // its velocity weight times the duration. Early braking offsets two
  // fifths of the incoming vertical motion there with the same onset speed.
  return fit((-4 * velocity.y) / end) ?? authored;
}

/*
 * The greater of a miss and one sole's, its height above the floor and its
 * distance from its footprint.
 */
function missed(
  miss: number,
  sole: readonly IAutoMovieMotionHumanFoot.ISocket[],
  targets: readonly IAutoMovieVector3[],
): number {
  return sole.reduce(
    (most: number, { point }, i: number): number =>
      Math.max(
        most,
        Math.abs(point.y),
        AutoMovieEngineVector3.distance(point, targets[i]!),
      ),
    miss,
  );
}

/*
 * Boundary values for the jump's grounded absorption path.
 */

/*
 * Grounded endpoint in world metres and initial vertical acceleration.
 */
export interface IFitJumpAbsorptionPath {
  /*
   * The world root at the end of absorption, metres.
   */
  root: IAutoMovieVector3;
  /*
   * Upward acceleration at the start of absorption, metres per second
   * squared.
   */
  acceleration: number;
}
