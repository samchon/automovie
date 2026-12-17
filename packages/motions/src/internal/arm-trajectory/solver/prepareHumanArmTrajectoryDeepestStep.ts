import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareHumanArmShapeBoxDistance } from "../../arm-shape/prepareHumanArmShapeBoxDistance";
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
 * Parameter refuseAboveMm: For a verdict, report only the first probe
 * strictly past this limit in millimetres.
 * Returns: The reader for a frame step and its relative transforms. The step
 * reports the deepest sweep at the placed arm and the relevant audit part.
 */
export function prepareHumanArmTrajectoryDeepestStep(
  c: IHumanArmTrajectoryModelContext,
  a: number,
  k: number,
  shape: number,
  refuseAboveMm?: number,
): (
  g0: number,
  g1: number,
  carry0: Carry,
  carry1: Carry,
  point0?: Point,
  point1?: Point,
) => IStep {
  const s: IAutoMovieMotionHumanArmGeometry.IShape =
    c.frames[a]![k]!.shapes[shape]!;
  const sphere: ReturnType<typeof prepareHumanArmSweepHalfStepSphere> =
    prepareHumanArmSweepHalfStepSphere(s);
  const nearest: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapeNearest
  > = prepareNearest(s);
  const box: ReturnType<typeof prepareHumanArmShapeBoxDistance> | undefined =
    s.shape.kind === "hull" ? c.fixedBounds.distance(s) : undefined;
  const planes: ReturnType<typeof preparePlanes> | undefined =
    s.shape.kind === "hull" && s.shape.hull !== undefined
      ? preparePlanes(s, s.shape.hull)
      : undefined;
  return (
    g0: number,
    g1: number,
    carry0: Carry,
    carry1: Carry,
    point0: Point = prepareHumanArmSweepHalfStepPoint(c.frames[a]![g0]!),
    point1: Point = prepareHumanArmSweepHalfStepPoint(c.frames[a]![g1]!),
  ): IStep => {
    // The cast follows a chord. Between free transport knots the played
    // curve can bow into the obstacle. Keep one spatial refinement step
    // inside the film limit there, leaving the prescribed ends and sites
    // at their authored allowances.
    const reserve: number =
      g0 > 0 && g1 < c.n - 1 &&
      c.sites[a]![g0] === undefined && c.sites[a]![g1] === undefined
        ? AutoMovieCoreFilmTolerance.REFINEMENT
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
              AutoMovieCoreVector3.distance(start.point, end.point)) /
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
        if (refuseAboveMm !== undefined && !(1000 * deepest > refuseAboveMm))
          continue;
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
        if (refuseAboveMm !== undefined) return best;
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
): ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeNearest> {
  try {
    return AutoMovieCorePhysics.preparePhysicalShapeNearest(shape.shape);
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
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    s.pose.position,
    AutoMovieCoreQuaternion.rotateVector(
      s.pose.rotation,
      s.shape.transform.position,
    ),
  );
  const cx: number = centre.x;
  const cy: number = centre.y;
  const cz: number = centre.z;
  const inv: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    AutoMovieCoreQuaternion.multiply(
      s.pose.rotation,
      s.shape.transform.rotation,
    ),
  );
  const qx: number = inv.x;
  const qy: number = inv.y;
  const qz: number = inv.z;
  const qw: number = inv.w;
  const xx: number = 2 * qx * qx;
  const yy: number = 2 * qy * qy;
  const zz: number = 2 * qz * qz;
  const xy: number = 2 * qx * qy;
  const xz: number = 2 * qx * qz;
  const yz: number = 2 * qy * qz;
  const wx: number = 2 * qw * qx;
  const wy: number = 2 * qw * qy;
  const wz: number = 2 * qw * qz;
  const r00: number = 1 - yy - zz;
  const r01: number = xy - wz;
  const r02: number = xz + wy;
  const r10: number = xy + wz;
  const r11: number = 1 - xx - zz;
  const r12: number = yz - wx;
  const r20: number = xz - wy;
  const r21: number = yz + wx;
  const r22: number = 1 - xx - yy;
  const faceCount: number = hull.faces.length;
  const packed: Float64Array = new Float64Array(faceCount * 4);
  for (let i: number = 0; i < faceCount; ++i) {
    const face = hull.faces[i]!;
    const o: number = i * 4;
    packed[o] = face.normal.x;
    packed[o + 1] = face.normal.y;
    packed[o + 2] = face.normal.z;
    packed[o + 3] = face.offset;
  }
  return (a: IAutoMovieVector3, b: IAutoMovieVector3): number => {
    const dax: number = a.x - cx;
    const day: number = a.y - cy;
    const daz: number = a.z - cz;
    const px: number = r00 * dax + r01 * day + r02 * daz;
    const py: number = r10 * dax + r11 * day + r12 * daz;
    const pz: number = r20 * dax + r21 * day + r22 * daz;
    const dbx: number = b.x - cx;
    const dby: number = b.y - cy;
    const dbz: number = b.z - cz;
    const qpx: number = r00 * dbx + r01 * dby + r02 * dbz;
    const qpy: number = r10 * dbx + r11 * dby + r12 * dbz;
    const qpz: number = r20 * dbx + r21 * dby + r22 * dbz;
    let most: number = -Infinity;
    for (let o: number = 0; o < packed.length; o += 4) {
      const nx: number = packed[o]!;
      const ny: number = packed[o + 1]!;
      const nz: number = packed[o + 2]!;
      const off: number = packed[o + 3]!;
      const hp: number = nx * px + ny * py + nz * pz - off;
      const hq: number = nx * qpx + ny * qpy + nz * qpz - off;
      const nearer: number = hp < hq ? hp : hq;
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
