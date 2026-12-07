import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISegment } from "./ISegment";
import type { ISolve } from "./ISolve";
import { NONE } from "./NONE";
import { fromTo } from "./fromTo";

/**
 * Prepare the two-link closed form. The middle joint is placed by the law of
 * cosines in the bend plane, the first link turned onto it (and, before a
 * hinge, rolled so the hinge's axis stands normal to the plane), then the
 * second link turned onto the target, each held within its limit.
 */
export function prepareTwoBone(reacher: IReacher): ISolve {
  const first: ILink = reacher.links[0]!;
  const second: ILink = reacher.links[1]!;
  const firstSegment: ISegment = reacher.segments[0]!;
  const a: number = firstSegment.length;
  const b: number = reacher.segments[1]!.length;
  if (a <= NONE || b <= NONE)
    throw new RangeError(
      `A two-bone reach needs both links to have length, not ${a} and ${b} metres`,
    );
  const near: number = Math.abs(a - b);
  const far: number = reacher.total;
  const differenceSquared: number = (a - b) * far;
  const hinge: IAutoMovieVector3 | null =
    second.hinge === null
      ? null
      : AutoMovieEngineQuaternion.rotateVector(
          second.rest.rotation,
          second.hinge,
        );
  return (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const span: IAutoMovieMotionChain.ISpan = { near, far };
    const rootFrame: IAutoMovieRigidTransform = first.child(
      goal.parent,
      rotations[0]!,
    );
    const root: IAutoMovieVector3 = rootFrame.position;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.target,
      root,
    );
    const d: number = AutoMovieEngineVector3.length(toward);
    // Out of reach: the posture so far, never a chain laid straight or folded
    // toward a target it cannot meet.
    if (d > span.far + NONE || d < span.near - NONE || d <= NONE)
      return { ...reacher.unchanged(goal, [...rotations]), span };
    const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(toward, 1 / d);
    const firstOffset: IAutoMovieVector3 = firstSegment.offset(
      rootFrame.rotation,
    );
    const side: IAutoMovieVector3 =
      goal.pole === undefined
        ? firstOffset
        : AutoMovieEngineVector3.subtract(goal.pole, root);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      side,
      AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(side, u)),
    );
    if (
      AutoMovieEngineVector3.length(across) <=
      1e-9 * Math.max(1, AutoMovieEngineVector3.length(side))
    )
      throw new RangeError(
        goal.pole === undefined
          ? "A two-bone reach of a straight chain along the line to its target needs a pole to name its bend plane"
          : "A two-bone reach's pole lies on the line from its root joint to its target",
      );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(across);
    const cosine: number =
      d >= far - NONE
        ? 1
        : d <= near + NONE
          ? Math.sign(a - b)
          : Math.max(-1, Math.min(1, (differenceSquared / d + d) / (2 * a)));
    const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(u, a * cosine),
        AutoMovieEngineVector3.scale(v, a * sine),
      ),
    );
    // The bend plane's two normals, along which a hinge's axis may stand; one
    // trial of none without a hinge.
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(u, v);
    const wanteds: readonly (IAutoMovieVector3 | null)[] =
      hinge === null
        ? [null]
        : [normal, AutoMovieEngineVector3.scale(normal, -1)];
    const firstTurn: IAutoMovieQuaternion = fromTo(
      firstOffset,
      AutoMovieEngineVector3.subtract(knee, root),
    );
    const firstRotation: IAutoMovieQuaternion = first.spun(
      goal.parent,
      rotations[0]!,
      firstTurn,
    );
    const firstPlaced: IAutoMovieRigidTransform = first.child(
      goal.parent,
      firstRotation,
    );
    let best: IAutoMovieMotionChain.IReachResult | null = null;
    for (const wanted of wanteds) {
      const trial: IAutoMovieQuaternion[] = [firstRotation, rotations[1]!];
      let placedRoot: IAutoMovieRigidTransform = firstPlaced;
      if (hinge !== null && wanted !== null) {
        // Roll the first link about its own segment so the hinge's axis
        // stands along the wanted normal.
        const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          firstSegment.offset(placedRoot.rotation),
        );
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          placedRoot.rotation,
          hinge,
        );
        const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          axis,
          AutoMovieEngineVector3.scale(
            along,
            AutoMovieEngineVector3.dot(axis, along),
          ),
        );
        if (AutoMovieEngineVector3.length(flat) > NONE) {
          const degrees: number =
            (Math.atan2(
              AutoMovieEngineVector3.dot(
                AutoMovieEngineVector3.cross(flat, wanted),
                along,
              ),
              AutoMovieEngineVector3.dot(flat, wanted),
            ) *
              180) /
            Math.PI;
          trial[0] = first.spun(
            goal.parent,
            trial[0]!,
            AutoMovieEngineQuaternion.prepareAxisAngle(along)(degrees),
          );
          placedRoot = first.child(goal.parent, trial[0]!);
        }
      }
      // The second link onto the target from where the middle joint now is.
      const middle: IAutoMovieRigidTransform = second.child(
        placedRoot,
        trial[1]!,
      );
      const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        goal.target,
        middle.position,
      );
      if (AutoMovieEngineVector3.length(to) > NONE)
        trial[1] = second.spun(
          placedRoot,
          trial[1]!,
          fromTo(reacher.tipOffset(middle.rotation), to),
        );
      const result: IAutoMovieMotionChain.IReachResult = {
        ...reacher.unchanged(goal, trial),
        span,
      };
      if (best === null || result.residual < best.residual) best = result;
    }
    return best!;
  };
}
