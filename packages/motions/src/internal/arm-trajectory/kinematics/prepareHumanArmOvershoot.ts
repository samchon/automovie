import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  type AutoMovieCorePhysics,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanShapeFramingFramed } from "../../pose-clearance/IHumanShapeFramingFramed";
import { prepareHumanShapeFramingBeyond } from "../../pose-clearance/prepareHumanShapeFramingBeyond";
import type { IHumanArmOvershootRoom } from "./IHumanArmOvershootRoom";
import type { IHumanArmOvershootRoomShape } from "./IHumanArmOvershootRoomShape";
import { prepareHumanArmObstacleShapes } from "./prepareHumanArmObstacleShapes";
import { prepareHumanArmOvershootRoom } from "./prepareHumanArmOvershootRoom";

/**
 * How far a forearm lies inside the room it needs, as degrees of upper arm
 * turn, the unit a range of motion overshoot has: varying elbow and wrist
 * candidates read against one unchanged room. The lists, their placed geometry,
 * body measurements and goal metadata must remain unchanged until the caller
 * releases the reader.
 * Parameter body: The body, for the forearm's radius and the upper arm's length.
 * Parameter side: The arm.
 * Parameter others: Placed colliders the wrist has no goal on (another body's);
 * none when absent.
 * Parameter goal: Whether the wrist is where a goal put it, which excuses its own
 * depth in the trunk's shapes; a carried arm between its ends has none.
 * Parameter rests: Placed colliders of another body the goal lays the hand on (the
 * partner's segment a palm rests on); none when absent.
 * Parameter readers: Profile geometry bound for repeated limb placements.
 * Returns: The reader at the trunk's placed colliders, the world point the other
 * arm's goal will put its wrist at, while that arm is still to be fitted (the
 * plane keeps that arm's room only when it lies on this arm's side; absent, the
 * room is kept unless the other arm's colliders are among the trunk's), and the
 * world point the goal hints the elbow toward, which the elbow may follow across
 * the median plane by up to the forearm's radius beyond it, none when absent. It
 * gives the reader of the degrees at an elbow and a wrist, world metres: 0 when
 * the forearm clears every shape and the elbow keeps its side.
 */
export function prepareHumanArmOvershoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IFramed[] = [],
  goal: boolean = true,
  rests: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  readers: ReturnType<typeof prepareHumanArmObstacleShapes> =
    prepareHumanArmObstacleShapes(body, side),
): (
  shapes: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  rival?: IAutoMovieVector3,
  hint?: IAutoMovieVector3,
) => (elbow: IAutoMovieVector3, wrist: IAutoMovieVector3) => number {
  const roomOf: ReturnType<typeof prepareHumanArmOvershootRoom> =
    prepareHumanArmOvershootRoom(others, rests, side, readers);
  const radius: number = body.measure.forearmRadius;
  const upperArm: number = body.measure.upperArm;
  const samples: ISample[] = Array.from(
    { length: SAMPLES },
    (_: unknown, i: number): ISample => {
      const s: number = i / SAMPLES;
      return {
        s,

        // The skin may press its depth (`AutoMovieCoreFilmTolerance.SELF`)
        // into a surface anywhere along the forearm, as the contact verdicts
        // allow, and no deeper.
        needed: Math.max(
          radius * (1 - s),
          radius - AutoMovieCoreFilmTolerance.SELF,
        ),
      };
    },
  );
  return (
    shapes: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    rival?: IAutoMovieVector3,
    hint?: IAutoMovieVector3,
  ): ((elbow: IAutoMovieVector3, wrist: IAutoMovieVector3) => number) =>
    prepareCandidates(
      radius,
      upperArm,
      samples,
      goal,
      roomOf(shapes),
      rival,
      hint,
    );
}

/**
 * One sample of a forearm's axis.
 */
interface ISample {
  /**
   * Its share of the way from the elbow to the wrist.
   */
  s: number;

  /**
   * The clearance it needs, metres.
   */
  needed: number;
}

/**
 * Candidates read against one unchanged room. A hinged fit reads every
 * candidate: the near shapes and the axis samples are the call's own, and the
 * room's distance readers are prepared once, one a shape in the room's order.
 */
function prepareCandidates(
  radius: number,
  upperArm: number,
  samples: readonly ISample[],
  goal: boolean,
  room: IHumanArmOvershootRoom,
  rival: IAutoMovieVector3 | undefined,
  hint: IAutoMovieVector3 | undefined,
): (elbow: IAutoMovieVector3, wrist: IAutoMovieVector3) => number {
  // The elbow's side: it goes no farther across the chest's median plane
  // than its goal asks, by the wrist or by the elbow's own hint, so a hand
  // sent across the body takes its elbow as far as the goal asks and no
  // farther, and a hand on its own side keeps its elbow there unless the
  // hint asks it across (a hand put ahead of its own shoulder, with a
  // partner too close to clear, had its elbow fitted 61 mm across). An
  // elbow is at its hint while its flesh covers the hint's place, so its
  // axis may lie a forearm's radius beyond it: an arm wrestle hints its
  // elbow onto the midline, where the place the elbow's circle offers
  // nearest the hint lies a few millimetres across.
  // While the other arm is still to come, the plane also stands in for that
  // arm's room, by the forearm's radius; only then, since an arm fitted,
  // hanging or resting has its own colliders among the shapes, and only
  // while the goal it will be fitted to (`rival`) lies on this arm's side:
  // an arm wrestle's elbow on the midline ahead of the sternum, its other
  // hand on its own side, was lifted 50 mm off its place by the margin.
  const centre: IAutoMovieVector3 | undefined = room.chest?.pose.position;
  const out: IAutoMovieVector3 = room.out;
  const kept: number =
    centre !== undefined &&
    !room.present &&
    (rival === undefined || own(rival, centre, out) > -radius)
      ? radius
      : 0;
  const hinted: number =
    centre === undefined || hint === undefined
      ? Infinity
      : own(hint, centre, out) - radius;
  const pressed: number = radius - AutoMovieCoreFilmTolerance.SELF;
  const shapes: readonly IHumanArmOvershootRoomShape[] = room.shapes;
  const shapeCount: number = shapes.length;
  // Bind a hull's face-plane reader only if a candidate reaches its sphere.
  const readers: (IShapeReader | undefined)[] = new Array(shapeCount);
  const sampleCount: number = samples.length;
  // Re-entrancy-guarded overwritten scratch workspace (zero per-call heap allocations).
  const sharedNear: IShapeReader[] = new Array<IShapeReader>(shapeCount);
  const sharedPoint: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
  let busy: boolean = false;
  return (elbow: IAutoMovieVector3, wrist: IAutoMovieVector3): number => {
    const ownShared: boolean = !busy;
    if (ownShared) busy = true;
    const near: IShapeReader[] = ownShared
      ? sharedNear
      : new Array<IShapeReader>(shapeCount);
    const point: { x: number; y: number; z: number } = ownShared
      ? sharedPoint
      : { x: 0, y: 0, z: 0 };
    try {
      let depth: number =
        centre === undefined
          ? 0
          : Math.max(
              0,
              Math.min(kept, own(wrist, centre, out), hinted) -
                own(elbow, centre, out),
            );

      const ex: number = wrist.x - elbow.x;
      const ey: number = wrist.y - elbow.y;
      const ez: number = wrist.z - elbow.z;
      const segLenSq: number = ex * ex + ey * ey + ez * ez;
      const invSegLenSq: number = segLenSq > 0 ? 1 / segLenSq : 0;

      // A shape whose bounding sphere the forearm's axis stays a radius from
      // cannot be within a radius of any axis point, so it is not sampled.
      const low: number = Math.min(elbow.y, wrist.y);
      const high: number = Math.max(elbow.y, wrist.y);
      let nearCount: number = 0;
      for (let i: number = 0; i < shapeCount; ++i) {
        const shape: IHumanArmOvershootRoomShape = shapes[i]!;
        const bound: IHumanShapeFramingFramed = shape.framed;
        const bc: IAutoMovieVector3 = bound.centre;
        const limit: number = bound.radius + radius;
        const farLimit: number = limit + MARGIN;
        // Most leg shapes are below the entire forearm.
        if (bc.y < low - farLimit || bc.y > high + farLimit) continue;
        const t: number =
          segLenSq > 0
            ? Math.min(
                1,
                Math.max(
                  0,
                  ((bc.x - elbow.x) * ex +
                    (bc.y - elbow.y) * ey +
                    (bc.z - elbow.z) * ez) *
                    invSegLenSq,
                ),
              )
            : 0;
        const qx: number = bc.x - (elbow.x + ex * t);
        const qy: number = bc.y - (elbow.y + ey * t);
        const qz: number = bc.z - (elbow.z + ez * t);
        const dSq: number = qx * qx + qy * qy + qz * qz;
        if (dSq > farLimit * farLimit) continue;
        const gap: number = Math.sqrt(dSq) - limit;
        if (gap > MARGIN) continue;
        if (
          gap >= -MARGIN &&
          AutoMovieCoreMath.closestPointsBetweenSegments(
            elbow,
            wrist,
            bc,
            bc,
          ).distance -
            bound.radius >=
            radius
        )
          continue;
        near[nearCount++] = readers[i] ??= {
          shape,
          distance: shape.distance,
          beyond: prepareHumanShapeFramingBeyond(bound),
        };
      }
      if (nearCount === 0) return degrees(depth, upperArm);

      // The goal may put the wrist inside a shape or against a support.
      // Both constraints use the same signed distance at the wrist.
      let grazing: number = 0;
      let resting: number = 0;
      if (goal) {
        for (let i: number = 0; i < nearCount; ++i) {
          const { shape, distance, beyond }: IShapeReader = near[i]!;
          const mayGraze: boolean = !shape.free && !beyond(wrist, MARGIN);
          const mayRest: boolean = shape.rest && !beyond(wrist, pressed + MARGIN);
          if (!mayGraze && !mayRest) continue;
          const clearance: number = distance(wrist, wrist);
          if (mayGraze && clearance < grazing) grazing = clearance;
          if (mayRest && clearance - pressed < resting)
            resting = clearance - pressed;
        }
      }

      for (let k: number = 0; k < sampleCount; ++k) {
        const { s, needed }: ISample = samples[k]!;
        point.x = elbow.x + ex * s;
        point.y = elbow.y + ey * s;
        point.z = elbow.z + ez * s;
        for (let i: number = 0; i < nearCount; ++i) {
          const { shape, distance, beyond }: IShapeReader = near[i]!;
          // A shape that cannot ask more than the depth already found leaves
          // the greatest as it is: the needed clearance less the least the
          // distance can be, `grazing` only lowering it.
          if (beyond(point, needed - depth + MARGIN)) continue;
          const candidate: number =
            needed +
            (shape.rest ? resting * s : shape.free ? 0 : grazing * s) -
            distance(point, point);
          if (candidate > depth) depth = candidate;
        }
      }
      return degrees(depth, upperArm);
    } finally {
      if (ownShared) busy = false;
    }
  };
}

/**
 * A shape of the room and its distance reader.
 */
interface IShapeReader {
  /**
   * The shape.
   */
  shape: IHumanArmOvershootRoomShape;

  /**
   * Its distance to a segment.
   */
  distance: AutoMovieCorePhysics.SegmentDistance;

  /**
   * Whether a point lies beyond a bound outside its framed shape.
   */
  beyond: (p: IAutoMovieVector3, bound: number) => boolean;
}

/**
 * A point's signed offset from the chest's median plane toward the arm's side,
 * metres.
 */
function own(
  p: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  out: IAutoMovieVector3,
): number {
  return (
    (p.x - centre.x) * out.x +
    (p.y - centre.y) * out.y +
    (p.z - centre.z) * out.z
  );
}

/**
 * A depth as degrees of turn at the shoulder, over the upper arm's length.
 */
function degrees(metres: number, upperArm: number): number {
  return ((metres / upperArm) * 180) / Math.PI;
}

/**
 * How far, metres, a bound must clear what it is compared with before a query
 * is spared: far above the rounding of a body-scale distance, far below
 * anything a forearm's room reads.
 */
const MARGIN: number = 1e-9;

/**
 * The intervals a forearm's axis is sampled in, from the elbow to short of the
 * wrist.
 */
const SAMPLES: number = 8;
