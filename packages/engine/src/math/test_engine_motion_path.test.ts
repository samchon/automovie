import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionPath,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineMotionPath` lays a curve through points and reads it by arc
 * length, and reads a planned trajectory's route the same way.
 *
 * Scenarios:
 *
 * 1. A straight path (0, 0, 0), (0, 0, 4), (3, 0, 4) is 7 m long; 5 m along it
 *    stands at (1, 0, 4) heading +X, and its frame's +Z is its tangent and +Y
 *    up.
 * 2. Past its ends it runs straight on.
 * 3. The place nearest (1, 2, 2) is (0, 0, 2) at 2 m, 3 - 1 = sqrt(5) away; a
 *    point beside the corner reads the corner.
 * 4. A smooth path through unevenly spaced collinear points reads distance
 *    itself.
 * 5. Equal Catmull-Rom knot widths give a closed-form midpoint and tangent.
 *    An asymmetric curve also checks continuity, curvature and projection.
 * 6. A closed path wraps, and its frame returns to its start although the loop
 *    is not planar.
 * 7. A tilt of 0, 90 and 90 degrees turns the frame 45 degrees half way along
 *    the first segment and 90 at the end.
 * 8. Too few points, equal consecutive points, missing tilts and an up along
 *    the first tangent are refused.
 * 9. A plan of 5 m straight and a quarter turn left of radius 4 reads its own
 *    distances: half way round the turn it stands 5 + 4 sin 45 ahead and 4 - 4
 *    cos 45 to the left, bending 1/4 toward the centre. A point directly above
 *    the 15-degree place projects to that distance within film refinement.
 */
export function test_engine_motion_path(): void {
  // 1.
  const corner: AutoMovieEngineMotionPath.IPrepared = path({
    points: [point(0, 0, 0), point(0, 0, 4), point(3, 0, 4)],
    join: "straight",
  });
  const along: AutoMovieEngineMotionPath.ISample = corner.at(5);
  TestValidator.predicate(
    "a straight path is measured along its segments",
    nclose(corner.length, 7, 1e-12) &&
      !corner.closed &&
      vclose(along.point, point(1, 0, 4), 1e-12) &&
      vclose(along.tangent, point(1, 0, 0), 1e-12) &&
      vclose(axis(along.rotation, 2), point(1, 0, 0), 1e-12) &&
      vclose(axis(along.rotation, 1), point(0, 1, 0), 1e-12) &&
      vclose(along.curvature, point(0, 0, 0), 1e-12),
  );

  // 2.
  TestValidator.predicate(
    "it runs straight on past its ends",
    vclose(corner.at(-2).point, point(0, 0, -2), 1e-12) &&
      vclose(corner.at(9).point, point(5, 0, 4), 1e-12),
  );

  // 3.
  const beside: AutoMovieEngineMotionPath.INearest = corner.nearest(
    point(1, 2, 2),
  );
  TestValidator.predicate(
    "the nearest place is found",
    nclose(beside.distance, 2, 1e-12) &&
      nclose(beside.gap, Math.sqrt(5), 1e-12) &&
      nclose(corner.nearest(point(-1, 0, 5)).distance, 4, 1e-12) &&
      nclose(corner.nearest(point(1, 0, 3)).distance, 3, 1e-12),
  );

  // 4.
  const line: AutoMovieEngineMotionPath.IPrepared = path({
    points: [point(0, 0, 0), point(0, 0, 1), point(0, 0, 5), point(0, 0, 6)],
  });
  TestValidator.predicate(
    "a smooth line is as long as its points' span",
    nclose(line.length, 6, 1e-6),
  );
  for (let distance: number = 0; distance <= 6; distance += 0.25)
    TestValidator.predicate(
      "a smooth line reads distance itself",
      vclose(
        line.at(distance).point,
        point(0, 0, distance),
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );

  // 5.
  const symmetric: AutoMovieEngineMotionPath.IPrepared = path({
    points: [point(-1, 0, 1), point(0, 0, 0), point(1, 0, 1), point(2, 0, 0)],
  });
  // Equal chord lengths give central endpoint tangents (1, 0, 0).
  // The central polynomial is (u, 0, 3u² - 2u³) with half-turn symmetry.
  const midpoint: AutoMovieEngineMotionPath.ISample = symmetric.at(
    symmetric.length / 2,
  );
  TestValidator.predicate(
    "half the arc lies at the central cubic's symmetry point",
    vclose(midpoint.point, point(0.5, 0, 0.5), 1e-10) &&
      vclose(midpoint.tangent, point(2 / Math.sqrt(13), 0, 3 / Math.sqrt(13)), 1e-10) &&
      vclose(midpoint.curvature, point(0, 0, 0), 1e-10),
  );
  const points: IAutoMovieVector3[] = [
    point(0, 0, 0),
    point(1, 0.5, 2),
    point(3, 0, 2.5),
    point(3.5, 1, 5),
    point(0, 2, 6),
  ];
  const curve: AutoMovieEngineMotionPath.IPrepared = path({ points });
  for (const through of points) {
    const at: AutoMovieEngineMotionPath.INearest = curve.nearest(through);
    TestValidator.predicate(
      "it passes through its points",
      nclose(at.gap, 0, 1e-9),
    );
    TestValidator.predicate(
      "its tangent is continuous there",
      vclose(
        curve.at(at.distance - 1e-6).tangent,
        curve.at(at.distance + 1e-6).tangent,
        1e-4,
      ),
    );
  }
  const steps: number = 2000;
  let measured: number = 0;
  let last: IAutoMovieVector3 = curve.at(0).point;
  for (let k: number = 1; k <= steps; ++k) {
    const distance: number = (curve.length * k) / steps;
    const sample: AutoMovieEngineMotionPath.ISample = curve.at(distance);
    measured += AutoMovieEngineVector3.distance(last, sample.point);
    last = sample.point;
    TestValidator.predicate(
      "its chords measure its distances",
      nclose(measured, distance, AutoMovieEngineFilmTolerance.REFINEMENT),
    );
  }
  for (let k: number = 1; k < 40; ++k) {
    const distance: number = (curve.length * (k + 0.3)) / 41;
    const sample: AutoMovieEngineMotionPath.ISample = curve.at(distance);
    const step: number = 1e-5;
    const turned: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        curve.at(distance + step).tangent,
        curve.at(distance - step).tangent,
      ),
      1 / (2 * step),
    );
    TestValidator.predicate(
      "its curvature is its tangent's rate",
      AutoMovieEngineVector3.distance(turned, sample.curvature) <=
        0.01 * (1 + AutoMovieEngineVector3.length(sample.curvature)),
    );
    const found: AutoMovieEngineMotionPath.INearest = curve.nearest(
      sample.point,
    );
    TestValidator.predicate(
      "the nearest place to its own point is that place",
      nclose(found.gap, 0, 1e-9) &&
        nclose(
          found.distance,
          distance,
          AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
    );
  }

  // 6.
  const loop: AutoMovieEngineMotionPath.IPrepared = path({
    points: [
      point(2, 0, 0),
      point(0, 1, 2),
      point(-2, 0, 0),
      point(0, -1, -2),
      point(1.5, 2, -1.5),
    ],
    closed: true,
  });
  TestValidator.predicate(
    "a closed path wraps",
    loop.closed &&
      vclose(loop.at(loop.length + 1).point, loop.at(1).point, 1e-9) &&
      vclose(loop.at(-1).point, loop.at(loop.length - 1).point, 1e-9),
  );
  TestValidator.predicate(
    "its frame returns to its start",
    qclose(loop.at(0).rotation, loop.at(loop.length - 1e-7).rotation, 1e-9),
  );

  // 7.
  const canted: AutoMovieEngineMotionPath.IPrepared = path({
    points: [point(0, 0, 0), point(0, 0, 2), point(0, 0, 4)],
    tilt: [0, 90, 90],
  });
  TestValidator.predicate(
    "the tilt turns the frame about the tangent",
    vclose(
      axis(canted.at(1).rotation, 1),
      point(-Math.SQRT1_2, Math.SQRT1_2, 0),
      1e-3,
    ) && vclose(axis(canted.at(4).rotation, 1), point(-1, 0, 0), 1e-9),
  );

  // 8.
  refuses("points", "points", { points: [point(0, 0, 0)] });
  refuses("points", "points", {
    points: [point(0, 0, 0), point(0, 0, 1)],
    closed: true,
  });
  refuses("coincident", "points[1]", {
    points: [point(0, 0, 0), point(0, 0, 0), point(0, 0, 1)],
  });
  refuses("tilt", "tilt", {
    points: [point(0, 0, 0), point(0, 0, 1)],
    tilt: [0],
  });
  refuses("up", "up", { points: [point(0, 0, 0), point(0, 1, 0)] });

  // 9.
  const plan: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [
        { kind: "straight", length: 5 },
        { kind: "turn", radius: 4, angle: 90 },
      ],
      cruise: 2,
      acceleration: 1,
      deceleration: 1,
    });
  if (!plan.success) throw new Error("the route must plan");
  const route: AutoMovieEngineMotionPath.IPrepared =
    AutoMovieEngineMotionPath.fromPlan(plan.plan);
  const bend: AutoMovieEngineMotionPath.ISample = route.at(5 + Math.PI);
  TestValidator.predicate(
    "a plan is read by its own distances",
    nclose(route.length, 5 + 2 * Math.PI, 1e-9) &&
      vclose(
        bend.point,
        point(4 - 4 * Math.SQRT1_2, 0, 5 + 4 * Math.SQRT1_2),
        1e-6,
      ) &&
      vclose(bend.tangent, point(Math.SQRT1_2, 0, Math.SQRT1_2), 1e-6) &&
      vclose(
        bend.curvature,
        point(Math.SQRT1_2 / 4, 0, -Math.SQRT1_2 / 4),
        1e-6,
      ) &&
      vclose(axis(bend.rotation, 2), bend.tangent, 1e-9),
  );
  const centre: AutoMovieEngineMotionPath.INearest = route.nearest(
    point(3, 1, 2),
  );
  TestValidator.predicate(
    "its nearest place is found",
    nclose(centre.distance, 2, AutoMovieEngineFilmTolerance.REFINEMENT) &&
      nclose(
        centre.gap,
        Math.sqrt(10),
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
  );
  const angle: number = Math.PI / 12;
  const circlePoint: IAutoMovieVector3 = point(
    4 - 4 * Math.cos(angle),
    0,
    5 + 4 * Math.sin(angle),
  );
  const nearestBend: AutoMovieEngineMotionPath.INearest = route.nearest({
    ...circlePoint,
    y: 1,
  });
  TestValidator.predicate(
    "the refined turn projects to the expected point and arc distance",
    nclose(
      nearestBend.distance,
      5 + 4 * angle,
      AutoMovieEngineFilmTolerance.REFINEMENT,
    ) &&
      vclose(
        nearestBend.point,
        circlePoint,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ) &&
      nclose(nearestBend.gap, 1, AutoMovieEngineFilmTolerance.REFINEMENT),
  );
  TestValidator.predicate(
    "it runs straight on past its ends",
    vclose(route.at(-3).point, point(0, 0, -3), 1e-6),
  );
}

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function axis(rotation: IAutoMovieQuaternion, index: number): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    rotation,
    point(index === 0 ? 1 : 0, index === 1 ? 1 : 0, index === 2 ? 1 : 0),
  );
}

function path(
  props: AutoMovieEngineMotionPath.IProps,
): AutoMovieEngineMotionPath.IPrepared {
  const result: ReturnType<typeof AutoMovieEngineMotionPath.prepare> =
    AutoMovieEngineMotionPath.prepare(props);
  if (!result.success) throw new Error(result.fix);
  return result.value;
}

function refuses(
  type: AutoMovieEngineMotionPath.RefusalKind,
  at: string,
  props: AutoMovieEngineMotionPath.IProps,
): void {
  const result: ReturnType<typeof AutoMovieEngineMotionPath.prepare> =
    AutoMovieEngineMotionPath.prepare(props);
  TestValidator.predicate(
    `a path is refused as ${type}`,
    !result.success && result.type === type && result.axis === at,
  );
}
