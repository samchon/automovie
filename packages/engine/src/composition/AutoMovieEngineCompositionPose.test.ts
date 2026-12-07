import assert from "node:assert/strict";
import { nclose, throwsError, vclose } from "@automovie/config";
import type { IAutoMovieFramingGoal, IAutoMovieResolveMutualGoal, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineCompositionPose } from "./AutoMovieEngineCompositionPose";

describe("AutoMovieEngineCompositionPose.prepareResolveFraming", (): void => {
  /**
   * `AutoMovieEngineCompositionPose.resolveFraming` places a camera so the
   * subjects' enclosing sphere fills the declared share of the vertical field of
   * view, at distance `d = r / (fill tan(fov / 2))`.
   *
   * Goal: fill 0.5, field of view pi / 2 (so tan(fov / 2) = 1).
   *
   * Scenarios:
   *
   * 1. One unit sphere at the origin, bearing 0: radius 1, distance 2, camera (0, 0,
   *    2).
   * 2. Two unit spheres at x = -2 and x = 2, bearing pi / 2: target (0, 0, 0),
   *    radius 3, distance 6, camera (6, 0, 0).
   * 3. An unknown subject, a fill of 0 and no subjects are refused.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Describes one and two enclosing spheres and the unknown subject, zero fill and empty subject refusals.
   * @evidence contracts/development/testing.md#behavioral-verification Calls CompositionPose.resolveFraming with resident subject spheres and authored bearing, fill and field of view, then checks the returned target, radius and camera coordinates.
   * @evidence contracts/development/testing.md#independent-expectations The symmetric spheres centred at x = -2 and x = 2 with radius 1 extend to x = -3 and +3. At half fill and a right-angle field, camera distances are twice the measured radii along the declared bearings.
   */
  test("AutoMovieEngineCompositionPose.resolveFraming places a camera so the subjects' enclosing sphere fills the declared share of the vertical field of view, at distance d = r / (fill tan(fov / 2))", (): void => {
    function goal(
      subjects: string[],
      bearing: number,
      fill: number = 0.5,
    ): IAutoMovieFramingGoal {
      return {
        subjects,
        fill,
        bearing,
        elevation: 0,
        fieldOfView: Math.PI / 2,
      };
    }
    const state = {
      a: { center: { x: 0, y: 0, z: 0 }, radius: 1 },
      left: { center: { x: -2, y: 0, z: 0 }, radius: 1 },
      right: { center: { x: 2, y: 0, z: 0 }, radius: 1 },
    };
    const one = AutoMovieEngineCompositionPose.prepareResolveFraming(
      goal(["a"], 0),
    )(state);
    assert.ok(nclose(one.radius, 1, 1e-12), "one radius");
    assert.ok(nclose(one.position.x, 0, 1e-12) &&
        nclose(one.position.y, 0, 1e-12) &&
        nclose(one.position.z, 2, 1e-12), "one camera");
    const two = AutoMovieEngineCompositionPose.prepareResolveFraming(
      goal(["left", "right"], Math.PI / 2),
    )(state);
    assert.deepEqual(two.target, { x: 0, y: 0, z: 0 }, "two target");
    assert.ok(nclose(two.radius, 3, 1e-12), "two radius");
    assert.ok(nclose(two.position.x, 6, 1e-12) &&
        nclose(two.position.y, 0, 1e-12) &&
        nclose(two.position.z, 0, 1e-12), "two camera");
    assert.ok(throwsError(() =>
        AutoMovieEngineCompositionPose.prepareResolveFraming(goal(["ghost"], 0))(
          state,
        ),
      ), "unknown");
    assert.ok(throwsError(() =>
        AutoMovieEngineCompositionPose.prepareResolveFraming(goal(["a"], 0, 0)),
      ), "fill");
    assert.ok(throwsError(() =>
        AutoMovieEngineCompositionPose.prepareResolveFraming(goal([], 0)),
      ), "empty");
  });
});

describe("AutoMovieEngineCompositionPose.prepareMutualGoal", (): void => {
  /** Shoulder height of both people, metres. */
  const SHOULDER: number = 1.5;

  /**
   * `resolveMutualGoal` finds where two hands meet. Without a preferred height it
   * is the lowest point of the circle where both comfortable-reach spheres meet,
   * both reaches scaled alike when they do not; with one it is the point along
   * the shoulder line where both arms are the same share of their reaches, at
   * that height clamped into the band both straight arms reach.
   *
   * Both people have a 0.6 m comfortable reach and a 0.8 m limit, shoulders at
   * 1.5 m, the second on +X at the given gap.
   *
   * Scenarios:
   *
   * 1. 1 m apart, the spheres meet on the circle at x = 0.5, radius sqrt(0.36 -
   *    0.25) = sqrt(0.11); its lowest point is (0.5, 1.5 - sqrt(0.11), 0), 0.6 m
   *    from each shoulder.
   * 2. 1.5 m apart, both reaches scale by 1.5 / 1.2 = 1.25 to 0.75 m, within the
   *    limit's 4/3, and the spheres touch at the midpoint (0.75, 1.5, 0).
   * 3. 2 m apart needs 5/3 > 4/3: refused, naming the 1.6 m the limits close.
   * 4. 1 m apart preferring 1.2 m: by symmetry the arms share at the midpoint, and
   *    1.2 m lies inside the band 1.5 ± sqrt(0.64 - 0.25), so the point is (0.5,
   *    1.2, 0); preferring 0.5 m clamps to the band's floor.
   * 5. 2 m apart preferring 1.5 m: no point lies within both limits, refused at the
   *    1.6 m the straight arms span.
   * 6. A zero reach, a reach past the limit and coincident shoulders are refused.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names intersecting and disjoint reach spheres, preferred-height retention and clamping, straight-arm limits and malformed sides.
   * @evidence contracts/development/testing.md#behavioral-verification Supplies equal-height shoulder coordinates and reach limits directly to CompositionPose.mutualGoal, then reads the point, reach distances and refusal messages.
   * @evidence contracts/development/testing.md#independent-expectations Equal sphere radii put the goal midway between shoulders. Pythagoras gives the comfortable drop sqrt(0.11) and the straight-arm drop sqrt(0.39). A gap of 1.5 m gives two 0.75 m reaches, and gaps beyond 1.6 m exceed both limits.
   */
  test("resolveMutualGoal finds where two hands meet", (): void => {
    const reach = { reach: 0.6, limit: 0.8 };
    const shoulder = (x: number): IAutoMovieVector3 => ({ x, y: SHOULDER, z: 0 });
    const natural = AutoMovieEngineCompositionPose.prepareMutualGoal({
      a: reach,
      b: reach,
    });
    function goal(
      gap: number,
      height?: number,
    ): IAutoMovieResolveMutualGoal.IGoal {
      const read =
        height === undefined
          ? natural
          : AutoMovieEngineCompositionPose.prepareMutualGoal({
              a: reach,
              b: reach,
              height,
            });
      return read(shoulder(0), shoulder(gap));
    }
    function at(
      result: IAutoMovieResolveMutualGoal.IGoal,
      point: IAutoMovieVector3,
      distance: number,
    ): boolean {
      return (
        vclose(result.point, point, 1e-12) &&
        nclose(result.distance[0], distance, 1e-12) &&
        nclose(result.distance[1], distance, 1e-12)
      );
    }

    assert.ok(at(goal(1), { x: 0.5, y: SHOULDER - Math.sqrt(0.11), z: 0 }, 0.6), "intersecting spheres meet at their circle's lowest point");
    assert.ok(at(goal(1.5), { x: 0.75, y: SHOULDER, z: 0 }, 0.75), "apart spheres scale alike until they touch");
    assert.ok(throwsError((): unknown => goal(2), ["gap of 2.000 m", "about 1.600 m"]), "beyond both limits is refused with the closable gap");

    const band: number = Math.sqrt(0.64 - 0.25);
    assert.ok(vclose(goal(1, 1.2).point, { x: 0.5, y: 1.2, z: 0 }, 1e-12), "a preferred height inside the band is kept at the shared share");
    assert.ok(vclose(goal(1, 0.5).point, { x: 0.5, y: SHOULDER - band, z: 0 }, 1e-12), "a preferred height below the band clamps to its floor");
    assert.ok(throwsError((): unknown => goal(2, SHOULDER), ["about 1.600 m"]), "no shared band is refused at the straight arms' span");

    assert.ok(throwsError(
        (): unknown =>
          AutoMovieEngineCompositionPose.prepareMutualGoal({
            a: { ...reach, reach: 0 },
            b: reach,
          }),
        "0 < reach <= limit",
      ) &&
        throwsError(
          (): unknown =>
            AutoMovieEngineCompositionPose.prepareMutualGoal({
              a: { ...reach, reach: 0.9 },
              b: reach,
            }),
          "0 < reach <= limit",
        ) &&
        throwsError(
          (): unknown =>
            natural(shoulder(0), shoulder(0)),
          "different places",
        ), "malformed sides are refused");
  });
});
