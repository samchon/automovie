import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieJointLimitRotation,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A chain aim turns its links so an axis fixed in the tip points at a world
 * target, shares the turn by each link's swing reach, holds every link within
 * its limit, declares an antiparallel turn's side by `up`, and repeats.
 *
 * Links stand on a world-identity parent at the origin, each with its twist
 * axis along the tip's +Z, which is the aimed axis, and targets lie far enough
 * (1 km) that a link's offset from the aimed axis's origin barely moves the
 * target's direction:
 *
 * Scenarios:
 *
 * 1. One free link aims +Z at a target on +X: the residual is below the default
 *    tolerance and the link's rotation carries +Z onto +X.
 * 2. Two free links of equal reach share a 90-degree aim equally: each turns 45
 *    degrees about +Y.
 * 3. A link held in a 30-degree cone aims 90 degrees away: it swings 30 degrees
 *    and the residual is 60.
 * 4. A 20-degree cone link above a free link share a 90-degree aim by their
 *    reaches, 20 to 180: 9 and 81 degrees, the residual below the tolerance.
 * 5. An aim straight away from the target turns about `up`: with up +Y the
 *    rotation is about +Y, with up +X about +X, and either brings +Z onto -Z.
 * 6. The same inputs give the same rotations.
 * 7. An empty chain, a budget of no passes, a negative tolerance, a target at the
 *    aimed axis's origin, and an antiparallel aim whose `up` lies along the
 *    aimed axis each throw a `RangeError`.
 * 8. Zero weight keeps a link's base and half weight turns a free link 45
 *    degrees. Invalid weights are refused. Fully held links report a
 *    180-degree residual without an up axis.
 * 9. A 1 m offset aiming at a 2 m target requires a 30-degree turn. A target
 *    inside the offset radius leaves the ray unchanged and reports its miss.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name swing sharing, limits, antiparallel turns, replay, weights, offset rays and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the kernel on synthetic chains and reads its rotations and residuals.
 * @evidence contracts/development/testing.md#independent-expectations The swing reach and weights give the shares of the turn and the limits give the residual. The offset ray forms right triangles whose sides give the 30-degree turn and the arctangent residual.
 */
export function test_engine_motion_chain_aim(): void {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: IDENTITY,
  };
  const FREE: IAutoMovieJointLimitRotation = { type: "free" };
  const cone = (swing: number): IAutoMovieJointLimitRotation => ({
    type: "cone",
    swing,
    twist: { min: -180, max: 180 },
  });
  // Each link's twist axis lies along the aimed +Z, so turning the aim is a
  // swing, which a cone bounds.
  const link = (
    name: string,
    limit: IAutoMovieJointLimitRotation,
    rise: number = 0,
  ): IAutoMovieMotionChain.ILink => ({
    link: name,
    rest: { position: { x: 0, y: rise, z: 0 }, rotation: IDENTITY },
    axes: {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
    },
    limit,
  });
  const far = (v: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(v, 1000);
  const aim = (
    chain: readonly IAutoMovieMotionChain.ILink[],
    target: IAutoMovieVector3,
    up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
  ): IAutoMovieMotionChain.IAimResult =>
    AutoMovieEngineMotionChain.prepareAim({
      chain,
      axis: { x: 0, y: 0, z: 1 },
    })({
      base: chain.map((): IAutoMovieQuaternion => IDENTITY),
      parent: origin,
      target,
      up,
    });
  const angle = (q: IAutoMovieQuaternion): number =>
    (2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180) / Math.PI;

  const one = aim([link("a", FREE)], far({ x: 1, y: 0, z: 0 }));
  TestValidator.predicate(
    "one free link brings its axis onto the target",
    one.residual <= AutoMovieEngineMotionChain.AIM_TOLERANCE &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(one.rotations[0]!, {
          x: 0,
          y: 0,
          z: 1,
        }),
        { x: 1, y: 0, z: 0 },
        1e-4,
      ),
  );

  const two = aim(
    [link("a", FREE), link("b", FREE)],
    far({ x: 1, y: 0, z: 0 }),
  );
  TestValidator.predicate(
    "two free links share the turn equally about +Y",
    nclose(angle(two.rotations[0]!), 45, 1e-3) &&
      nclose(angle(two.rotations[1]!), 45, 1e-3) &&
      nclose(two.rotations[0]!.x, 0, 1e-9) &&
      nclose(two.rotations[0]!.z, 0, 1e-9),
  );

  const held = aim([link("a", cone(30))], far({ x: 1, y: 0, z: 0 }));
  TestValidator.predicate(
    "a cone link swings to its half angle and leaves the rest as residual",
    nclose(angle(held.rotations[0]!), 30, 1e-6) &&
      nclose(held.residual, 60, 1e-3),
  );

  const passed = aim(
    [link("a", cone(20)), link("b", FREE)],
    far({ x: 1, y: 0, z: 0 }),
  );
  TestValidator.predicate(
    "two links share the turn by their reaches",
    nclose(angle(passed.rotations[0]!), 9, 1e-3) &&
      nclose(angle(passed.rotations[1]!), 81, 1e-3) &&
      passed.residual <= AutoMovieEngineMotionChain.AIM_TOLERANCE,
  );

  const behind: IAutoMovieVector3 = far({ x: 0, y: 0, z: -1 });
  const aboutY = aim([link("a", FREE)], behind, { x: 0, y: 1, z: 0 });
  const aboutX = aim([link("a", FREE)], behind, { x: 1, y: 0, z: 0 });
  const back = (q: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 0, z: 1 });
  TestValidator.predicate(
    "an aim straight away from the target turns about the declared up axis",
    nclose(aboutY.rotations[0]!.x, 0, 1e-9) &&
      nclose(aboutY.rotations[0]!.z, 0, 1e-9) &&
      nclose(aboutX.rotations[0]!.y, 0, 1e-9) &&
      nclose(aboutX.rotations[0]!.z, 0, 1e-9) &&
      vclose(back(aboutY.rotations[0]!), { x: 0, y: 0, z: -1 }, 1e-4) &&
      vclose(back(aboutX.rotations[0]!), { x: 0, y: 0, z: -1 }, 1e-4),
  );

  const chain: IAutoMovieMotionChain.ILink[] = [
    link("a", cone(25)),
    link("b", FREE, 0.3),
    link("c", cone(40), 0.2),
  ];
  const target: IAutoMovieVector3 = { x: 0.7, y: 1.4, z: -0.2 };
  const prepared = AutoMovieEngineMotionChain.prepareAim({
    chain,
    axis: { x: 0, y: 0, z: 1 },
  });
  const goal: AutoMovieEngineMotionChain.IAimGoal = {
    base: [IDENTITY, IDENTITY, IDENTITY],
    parent: origin,
    target,
    up: { x: 0, y: 1, z: 0 },
  };
  const replay = (): string => JSON.stringify(prepared(goal));
  const firstRead: string = replay();
  prepared({ ...goal, target: behind });
  TestValidator.equals(
    "a prepared aim is independent of preceding reads",
    replay(),
    firstRead,
  );

  const throws = (run: () => unknown): boolean => {
    try {
      run();
      return false;
    } catch (error) {
      return error instanceof RangeError;
    }
  };
  TestValidator.predicate(
    "an empty chain, a bad budget, a target at the origin and a degenerate up axis throw",
    throws(() => aim([], far({ x: 1, y: 0, z: 0 }))) &&
      [
        { iterations: 0, tolerance: 1e-3 },
        { iterations: 4, tolerance: -1 },
      ].every((solver: IAutoMovieMotionChain.ISolver): boolean =>
        throws(() =>
          AutoMovieEngineMotionChain.prepareAim({
            chain: [link("a", FREE)],
            axis: { x: 0, y: 0, z: 1 },
            solver,
          }),
        ),
      ) &&
      throws(() => aim([link("a", FREE)], { x: 0, y: 0, z: 0 })) &&
      throws(() => aim([link("a", FREE)], behind, { x: 0, y: 0, z: 1 })),
  );

  checkWeightedAndOffsetAim();
}

/** Check weighted turns and the geometry of a displaced aim ray. */
function checkWeightedAndOffsetAim(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const parent: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: identity,
  };
  const chain: IAutoMovieMotionChain.ILink[] = [
    { link: "root", rest: parent, limit: { type: "free" } },
    { link: "tip", rest: parent, limit: { type: "free" } },
  ];
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const weighted = AutoMovieEngineMotionChain.prepareAim({
    chain,
    axis,
    weights: [0, 0.5],
  });
  const base: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: -1 };
  const turned = weighted({
    base: [base, identity],
    parent,
    up,
    target: { x: 2, y: 0, z: 0 },
  });
  TestValidator.equals(
    "zero weight keeps the exact base",
    turned.rotations[0],
    base,
  );
  TestValidator.predicate(
    "45-degree correction and residual",
    () =>
      nclose(turned.residual, 45, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(turned.rotations[1]!, axis),
        { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 },
        1e-12,
      ),
  );

  const single = AutoMovieEngineMotionChain.prepareAim({
    chain: [chain[0]!],
    axis,
    weights: [1],
    offset: { position: { x: 1, y: 0, z: 0 }, rotation: identity },
  });
  const read = (z: number): IAutoMovieMotionChain.IAimResult =>
    single({ base: [identity], parent, target: { x: 0, y: 0, z }, up });
  const missed = read(0.5);
  const solved = read(2);
  TestValidator.predicate(
    "one metre lever on two metre radius gives a thirty-degree turn",
    () =>
      nclose(solved.residual, 0, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(solved.rotations[0]!, axis),
        { x: -0.5, y: 0, z: Math.sqrt(3) / 2 },
        1e-12,
      ),
  );
  TestValidator.predicate(
    "target inside lever radius leaves the ray unchanged",
    () =>
      nclose(missed.residual, (Math.atan(2) * 180) / Math.PI, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(missed.rotations[0]!, axis),
        axis,
        0,
      ),
  );
  TestValidator.error("one weight per link", () =>
    AutoMovieEngineMotionChain.prepareAim({ chain, axis, weights: [0.5] }),
  );
  TestValidator.error("weights in [0, 1]", () =>
    AutoMovieEngineMotionChain.prepareAim({ chain, axis, weights: [0, 2] }),
  );
  const held = AutoMovieEngineMotionChain.prepareAim({
    chain,
    axis,
    weights: [0, 0],
  });
  const behind = held({
    base: [identity, identity],
    parent,
    target: { x: 0, y: 0, z: -2 },
  });
  TestValidator.predicate(
    "antiparallel residual needs no turn axis when both links are held",
    () => behind.residual === 180,
  );
}
