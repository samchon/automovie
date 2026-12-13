import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
import { prepareHumanArmSweepHalfStepCarry } from "../clearance/prepareHumanArmSweepHalfStepCarry";
import { prepareHumanArmSweepHalfStepPoint } from "../clearance/prepareHumanArmSweepHalfStepPoint";
import {
  prepareHumanArmSweepHalfStepSphere,
} from "../clearance/prepareHumanArmSweepHalfStepSphere";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISwept as IHumanArmTrajectorySweepSwept } from "../human-arm-trajectory-sweep/ISwept";
import type { IHumanArmTrajectoryLinksLink } from "../kinematics/IHumanArmTrajectoryLinksLink";

/**
 * A part's deepest probe past its allowance over one frame step, as a sweep
 * (`HumanArmTrajectorySweep.links`); none where no probe passes it. The step is
 * TrajOpt's: each probe's chord between the step's two poses, carried into the
 * shape's frame, as the hull of consecutive poses is (Schulman et al. 2014,
 * section IV-B and IV-C). Free spans keep a spatial margin as in TrajOpt's
 * CastCollisionEvaluator (trajopt 23335de0, collision_terms.cpp). Each chord
 * is bounded first by the shape's bounding sphere and, for a hull, by the
 * box of its points (`HumanArmShapeBox`), and read exactly only where those
 * bounds could pass its allowance and the deepest so far (branch and bound).
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The interval's first waypoint, whose frame of the shape the probes
 * are carried into.
 * Parameter shape: The shape, by its index in the frame at `k`.
 * Returns: The reader for a frame step and its relative transforms. The step
 * reports the deepest sweep at the placed arm and the relevant audit part.
 */
export function prepareHumanArmTrajectoryDeepestStep(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  shape: number,
): (g0: number, g1: number, carry0: Carry, carry1: Carry) => IStep {
  const s: IAutoMovieMotionHumanArmGeometry.IShape =
    c.frames[a]![k]!.shapes[shape]!;
  const sphere: ReturnType<typeof prepareHumanArmSweepHalfStepSphere> =
    prepareHumanArmSweepHalfStepSphere(s);
  const nearest: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
  > = prepareNearest(s);
  const box: ReturnType<typeof prepareHumanArmShapeBoxDistance> | undefined =
    s.shape.kind === "hull" ? prepareHumanArmShapeBoxDistance(s) : undefined;
  const planes: ReturnType<typeof preparePlanes> | undefined =
    s.shape.kind === "hull" && s.shape.hull !== undefined
      ? preparePlanes(s, s.shape.hull)
      : undefined;
  return (g0: number, g1: number, carry0: Carry, carry1: Carry): IStep => {
    const point0: Point = prepareHumanArmSweepHalfStepPoint(c.frames[a]![g0]!);
    const point1: Point = prepareHumanArmSweepHalfStepPoint(c.frames[a]![g1]!);
    // The cast follows a chord. Between free transport knots the played
    // curve can bow into the obstacle. Keep one spatial refinement step
    // inside the film limit there, leaving the prescribed ends and sites
    // at their authored allowances.
    const reserve: number =
      g0 > 0 && g1 < c.n - 1 &&
      c.sites[a]![g0] === undefined && c.sites[a]![g1] === undefined
        ? AutoMovieEngineFilmTolerance.REFINEMENT
        : 0;
    return (
      placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
      link: IHumanArmTrajectoryLinksLink,
    ): IHumanArmTrajectorySweepSwept | undefined => {
      let best: IHumanArmTrajectorySweepSwept | undefined;
      let deepest: number = 0;
      for (const probe of link.probes) {
        const r: number = placed[k]!.probes[probe]![1];
        const allowance: number = Math.min(
          c.allowed(a, g0, probe, shape),
          c.allowed(a, g1, probe, shape),
        );
        const lower: number =
          allowance < 0 ? Math.min(0, allowance + reserve) : allowance;
        const start: ReturnType<Carry> = carry0(point0(placed[g0]!, probe));
        const end: ReturnType<Carry> = carry1(point1(placed[g1]!, probe));

        // The chord's least distance the bounding sphere allows: a probe it
        // shows within its allowance, or no deeper than the deepest so far, is
        // not read exactly.
        const bound: number = sphere(start.point, end.point) - r;
        if (bound >= lower || lower - bound <= deepest) continue;

        // The same for a hull's box, tighter on a long hull than its sphere. The
        // box's signed distance moves no faster than its point, so along a chord
        // of length L with end values b0 and b1 it is nowhere below
        // (b0 + b1 - L) / 2, and the hull lies inside the box. The exact reading
        // is the distance at a point of the chord, never below that least, so a
        // chord the box clears would read clear.
        if (box !== undefined) {
          const boxed: number =
            (box(start.point) +
              box(end.point) -
              AutoMovieEngineVector3.distance(start.point, end.point)) /
              2 -
            r;
          if (boxed >= lower || lower - boxed <= deepest) continue;
          if (planes !== undefined) {
            const faced: number = planes(start.point, end.point) - r;
            if (faced >= lower || lower - faced <= deepest) continue;
          }
        }
        const reading: IAutoMoviePhysicalShapeNearest.IResult = nearest(
          s.pose,
          start.point,
          end.point,
        );

        const clear: number = reading.distance - r;
        if (clear >= lower || lower - clear <= deepest) continue;
        deepest = lower - clear;
        best = {
          probe,
          shape,
          from: g0,
          start: start.point,
          first: start.turn,
          other: g1,
          to: end.point,
          turn: end.turn,
          clear,
          lower,
          near: reading,
        };
      }
      return best;
    };
  };
}

type IStep = (
  placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
  link: IHumanArmTrajectoryLinksLink,
) => IHumanArmTrajectorySweepSwept | undefined;

function prepareNearest(
  shape: IAutoMovieMotionHumanArmGeometry.IShape,
): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest> {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape.shape);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

/**
 * A point carried from a waypoint's frame of the shape to the interval's first.
 */
type Carry = ReturnType<typeof prepareHumanArmSweepHalfStepCarry>;

/**
 * A probe's place in the arm placed at a waypoint.
 */
type Point = ReturnType<typeof prepareHumanArmSweepHalfStepPoint>;

/**
 * A lower bound on a chord's signed distance from a hull, metres: the greatest,
 * over the hull's faces, of the nearer end's height above the face's plane. A
 * convex hull's signed distance is at least its greatest face height (equal
 * inside it), and a height is linear along the chord, so its least there is at
 * an end. The ends are carried into the hull's own frame as the exact reading
 * carries them (`physicalShapeNearest`): through the segment's pose, then the
 * shape's transform.
 */
function preparePlanes(
  s: IAutoMovieMotionHumanArmGeometry.IShape,
  hull: IAutoMoviePhysicalHullFaces.IHull,
): (a: IAutoMovieVector3, b: IAutoMovieVector3) => number {
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    s.pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      s.pose.rotation,
      s.shape.transform.position,
    ),
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    AutoMovieEngineQuaternion.multiply(
      s.pose.rotation,
      s.shape.transform.rotation,
    ),
  );
  return (a: IAutoMovieVector3, b: IAutoMovieVector3): number => {
    const p: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(a, centre),
    );
    const q: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(b, centre),
    );
    let most: number = -Infinity;
    for (const { normal: n, offset } of hull.faces) {
      const nearer: number = Math.min(
        n.x * p.x + n.y * p.y + n.z * p.z - offset,
        n.x * q.x + n.y * q.y + n.z * q.z - offset,
      );
      if (nearer > most) most = nearer;
    }
    return most - ROUNDING;
  };
}

/**
 * Metres taken off the face bound: far more than the rounding of two rotations
 * and a plane's height at points a few metres from the origin (about 1e-15 m),
 * as `HumanArmShapeBox` takes off its own.
 */
const ROUNDING: number = 1e-12;
