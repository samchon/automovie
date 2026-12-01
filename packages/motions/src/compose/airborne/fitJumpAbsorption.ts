import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { jumpGroundPosture } from "./jumpGroundPosture";
import { jumpState } from "./jumpState";
import { AutoMovieMotionHumanAuditLimits } from "../../audit/internal/AutoMovieMotionHumanAuditLimits";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareJumpStateLegs } from "./jumpState";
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
 * Parameter seconds: The absorption phase's duration in seconds.
 * Parameter demand: The current lowered posture at a candidate world root and
 * seconds since touchdown.
 * Returns: The tested absorption endpoint and its initial vertical
 * acceleration.
 */
export function fitJumpAbsorption(
  body: IAutoMovieMotionHumanBody,
  landing: IJumpLandingLanding,
  velocity: IAutoMovieVector3,
  seconds: number,
  demand: (
    root: IAutoMovieVector3,
    elapsed: number,
    read: IAutoMoviePoseResolution.Getter,
  ) => IAutoMovieMotionHumanPosture,
): IFitJumpAbsorptionPath {
  const limit: number = AutoMovieMotionHumanAuditLimits.jump;
  const { absorbed, stood }: IJumpLandingLanding = landing;
  const span: number = stood.y - absorbed.y;
  const authored: IFitJumpAbsorptionPath = { root: absorbed, acceleration: 0 };
  if (span <= 0 || seconds <= 0) return authored;

  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  const legs: IHumanPoseBones =
    prepareJumpStateLegs(body);
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    new Set(["leftFoot", "leftToes", "rightFoot", "rightToes"]),
  );
  const targets: Record<AutoMovieHumanSide, IAutoMovieVector3[]> = {
    left: HUMAN_FOOT_SOCKETS.map(
      (point): IAutoMovieVector3 =>
        prepareHumanFootPoint(body, "left", point)(landing.feet.left),
    ),
    right: HUMAN_FOOT_SOCKETS.map(
      (point): IAutoMovieVector3 =>
        prepareHumanFootPoint(body, "right", point)(landing.feet.right),
    ),
  };
  const times: number[] = AutoMovieMotionHumanSignature.times(
    0,
    seconds,
  ).filter((t: number): boolean => t < seconds);
  times.push(seconds);

  /*
   * Maximum sampled sole residual minus the existing metre budget.
   */
  function excess(depth: number, acceleration: number): number {
    const root: IAutoMovieVector3 = { ...absorbed, y: stood.y - depth };
    const path: (t: number) => IAutoMovieVector3 = prepareJumpPath(
      landing.touched,
      velocity,
      root,
      { x: 0, y: 0, z: 0 },
      seconds,
      { x: 0, y: acceleration, z: 0 },
    );
    let miss: number = 0;
    for (const t of times) {
      const posed: IJumpStateState = jumpState(
        body,
        jumpGroundPosture(body, demand(path(t), t, read), "landing", read),
        legs,
        read,
        projection,
      );
      const placed: ReturnType<typeof bones> = bones(posed.pose, read());
      for (const side of ["left", "right"] as const) {
        const sole: IAutoMovieMotionHumanFoot.ISocket[] = humanFootSockets(
          body,
          placed,
          side,
        );
        for (let i: number = 0; i < sole.length; ++i) {
          const point: IAutoMovieVector3 = sole[i]!.point;
          miss = Math.max(
            miss,
            Math.abs(point.y),
            AutoMovieEngineVector3.distance(point, targets[side][i]!),
          );
        }
      }
    }
    return miss - limit;
  }
  /*
   * At one acceleration, return the deepest verified endpoint in the bracket.
   */
  function fit(acceleration: number): IFitJumpAbsorptionPath | undefined {
    const deep: number = excess(span, acceleration);
    if (deep <= 0) return { root: absorbed, acceleration };
    const shallow: number = excess(0, acceleration);
    if (shallow > 0) return undefined;

    const depth: number = AutoMovieEngineMath.bracketedCrossing({
      f: (value: number): number => excess(value, acceleration),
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
  return fit((-4 * velocity.y) / seconds) ?? authored;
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
