import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieJointLimitRotation,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionChainTwoBone,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A chain reach brings a point fixed in the tip onto a world target: the
 * two-link closed form by the law of cosines, forward and backward reaching and
 * cyclic coordinate descent, each holding every link within its limit, an asked
 * tip attitude kept when the point still lands, and a target out of reach left
 * with its residual rather than reached for.
 *
 * The legs stand on a world-identity parent at the origin, hanging along -Y,
 * with +Z forward; each link's clinical axes are the default basis (flexion
 * about +X, twist about +Y):
 *
 * Scenarios:
 *
 * 1. Two free 0.4 m links reach a target 0.6 m below the hip with the pole in
 *    front: the knee lands where the law of cosines puts it, (0, -0.3,
 *    0.4·sin(acos 0.75)), and the point on the target; the pole behind mirrors
 *    the knee behind; a target exactly 0.8 m away lays both links straight
 *    onto it, each keeping its length.
 * 2. A target 0.9 m away, past the 0.8 m span, leaves the chain as it was, with a
 *    0.1 m residual and the span 0 to 0.8.
 * 3. A hinge knee (flexion 0 to 135 only) reaches the same target with the pole in
 *    front and with the pole to the side: either way the knee turns about its
 *    own flexion axis by 180 less the triangle's knee angle, acos(-0.125), and
 *    the point lands; to the side the thigh rolls a quarter turn so the hinge's
 *    axis stands normal to the bend plane, and the pole on the other side
 *    mirrors the knee.
 * 4. A target 0.1 m from the hip, inside the span but nearer than the knee's 135
 *    degrees fold, is missed: the thigh takes the law of cosines' place, the
 *    knee stops at exactly 135 and the residual is that stopped point's
 *    distance from the target. Each edge of the span is tried from both sides:
 *    a target 1e-6 m past 0.8 m is left with that residual, and unequal 0.45
 *    and 0.35 m links reach a target 1e-3 m outside their 0.1 m inner bound
 *    and leave one 1e-3 m inside it as they were.
 * 5. Three free 0.3 m links reach a target off their line by FABRIK and by CCD to
 *    the tolerance; a target past their 0.9 m leaves them as they were; a
 *    target 0.6 m down their own line leaves them hanging, 0.3 m short, with no
 *    pole, and with a pole in front FABRIK folds them forward onto it.
 * 6. Three links held in 10-degree cones are asked for a bend they cannot make:
 *    every link stops within its cone, at least one on its edge, and the
 *    residual stays.
 * 7. With an attitude the three free links can take (a pole naming the side the
 *    two links before the tip fold to), the tip takes it and the point lands;
 *    with one a 5-degree tip cone refuses, the point still lands and the result
 *    reports the attitude's miss.
 * 8. The same inputs give the same rotations.
 * 9. An empty chain, articulations not one per link, a two-bone reach of three
 *    links, a budget of no passes, a two-bone link of no length, a pole on the
 *    line to the target, and a straight chain along that line with no pole each
 *    throw a `RangeError`.
 * 10. Two one-metre segments retain their local span at a world offset of
 *     2^54 m, after an intervening read and edits to the authored geometry.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the closed form, the out-of-reach rule, the hinge roll, the limit stops, both iterative solvers, the attitude, determinism and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the kernel on synthetic legs and chains and reads its rotations, residuals, spans and attitude misses.
 * @evidence contracts/development/testing.md#independent-expectations The law of cosines gives the knee pose. The 135-degree triangle gives the folded residual. Two one-metre local segments give a 0 to 2 m span even where a one-metre displacement rounds away in world space.
 */
export function test_engine_motion_chain_reach(): void {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: IDENTITY,
  };
  const FREE: IAutoMovieJointLimitRotation = { type: "free" };
  const KNEE: IAutoMovieJointLimitRotation = {
    type: "clinical",
    constraint: {
      flexion: { min: 0, max: 135 },
      abduction: null,
      twist: null,
    },
  };
  const cone = (swing: number): IAutoMovieJointLimitRotation => ({
    type: "cone",
    swing,
    twist: { min: -180, max: 180 },
  });
  const link = (
    name: string,
    limit: IAutoMovieJointLimitRotation,
    drop: number,
  ): IAutoMovieMotionChain.ILink => ({
    link: name,
    rest: { position: { x: 0, y: -drop, z: 0 }, rotation: IDENTITY },
    limit,
  });
  const reach = (
    chain: readonly IAutoMovieMotionChain.ILink[],
    point: number,
    target: IAutoMovieVector3,
    solver: IAutoMovieMotionChain.IMethod,
    extra: Partial<AutoMovieEngineMotionChain.IReachGoal> = {},
  ): IAutoMovieMotionChain.IReachResult =>
    AutoMovieEngineMotionChain.prepareReach({
      chain,
      point: { x: 0, y: -point, z: 0 },
      solver,
    })({
      base: chain.map((): IAutoMovieQuaternion => IDENTITY),
      parent: origin,
      target,
      ...extra,
    });
  // World frames of a chain's links, root to tip.
  const frames = (
    chain: readonly IAutoMovieMotionChain.ILink[],
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieRigidTransform[] => {
    const out: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = origin;
    chain.forEach((l: IAutoMovieMotionChain.ILink, i: number): void => {
      frame = {
        position: AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            l.rest.position,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(frame.rotation, l.rest.rotation),
          rotations[i]!,
        ),
      };
      out.push(frame);
    });
    return out;
  };
  const degrees = (q: IAutoMovieQuaternion): number =>
    (2 * Math.acos(Math.min(1, Math.abs(q.w))) * 180) / Math.PI;
  const TWO: IAutoMovieMotionChainTwoBone = { type: "twoBone" };

  // 1. The law of cosines.
  const leg: IAutoMovieMotionChain.ILink[] = [
    link("thigh", FREE, 0),
    link("shank", FREE, 0.4),
  ];
  const below: IAutoMovieVector3 = { x: 0, y: -0.6, z: 0 };
  const front: IAutoMovieVector3 = { x: 0, y: -0.3, z: 1 };
  const free = reach(leg, 0.4, below, TWO, { pole: front });
  TestValidator.predicate(
    "two free links put the knee by the law of cosines and land the point",
    free.residual < 1e-9 &&
      vclose(
        frames(leg, free.rotations)[1]!.position,
        { x: 0, y: -0.3, z: 0.4 * Math.sqrt(1 - 0.75 * 0.75) },
        1e-9,
      ) &&
      free.span !== undefined &&
      nclose(free.span.near, 0, 1e-12) &&
      nclose(free.span.far, 0.8, 1e-12),
  );
  // The pole mirrored through the bend plane's normal mirrors the knee.
  const behind = reach(leg, 0.4, below, TWO, {
    pole: { x: 0, y: -0.3, z: -1 },
  });
  TestValidator.predicate(
    "a mirrored pole mirrors the knee and still lands the point",
    behind.residual < 1e-9 &&
      vclose(
        frames(leg, behind.rotations)[1]!.position,
        { x: 0, y: -0.3, z: -0.4 * Math.sqrt(1 - 0.75 * 0.75) },
        1e-9,
      ),
  );
  // A target exactly at the span lays the links straight along it, both
  // keeping their lengths.
  const reachOut: IAutoMovieVector3 = { x: 0, y: -0.48, z: 0.64 };
  const full = reach(leg, 0.4, reachOut, TWO, { pole: front });
  const straight: IAutoMovieRigidTransform[] = frames(leg, full.rotations);
  TestValidator.predicate(
    "a target at the span lays the chain straight onto it, lengths kept",
    full.residual < 1e-9 &&
      vclose(straight[1]!.position, { x: 0, y: -0.24, z: 0.32 }, 1e-9) &&
      nclose(AutoMovieEngineVector3.length(straight[1]!.position), 0.4, 1e-12),
  );

  // 2. Out of reach.
  const far = reach(leg, 0.4, { x: 0, y: -0.9, z: 0 }, TWO, { pole: front });
  TestValidator.predicate(
    "a target past the span leaves the chain as it was with its residual",
    far.rotations.every(
      (q: IAutoMovieQuaternion): boolean => degrees(q) < 1e-9,
    ) &&
      nclose(far.residual, 0.1, 1e-12) &&
      far.span !== undefined &&
      nclose(far.span.far, 0.8, 1e-12),
  );

  // 3. A hinge knee, pole in front and to the side.
  const knee: IAutoMovieMotionChain.ILink[] = [
    link("thigh", FREE, 0),
    link("shank", KNEE, 0.4),
  ];
  const flexion: number = 180 - (Math.acos(-0.125) * 180) / Math.PI;
  const bentAbout = (result: IAutoMovieMotionChain.IReachResult): boolean => {
    const q: IAutoMovieQuaternion = result.rotations[1]!;
    return (
      result.residual < 1e-9 &&
      nclose(q.y, 0, 1e-9) &&
      nclose(q.z, 0, 1e-9) &&
      q.x * Math.sign(q.w || 1) > 0 &&
      nclose(degrees(q), flexion, 1e-6)
    );
  };
  const ahead = reach(knee, 0.4, below, TWO, { pole: front });
  const aside = reach(knee, 0.4, below, TWO, { pole: { x: 1, y: -0.3, z: 0 } });
  const asideKnee: IAutoMovieVector3 = frames(knee, aside.rotations)[1]!
    .position;
  const mirrored = reach(knee, 0.4, below, TWO, {
    pole: { x: -1, y: -0.3, z: 0 },
  });
  const mirroredKnee: IAutoMovieVector3 = frames(knee, mirrored.rotations)[1]!
    .position;
  TestValidator.predicate(
    "a hinge knee bends about its own axis toward a front, a side or the mirrored side pole",
    bentAbout(ahead) &&
      bentAbout(aside) &&
      bentAbout(mirrored) &&
      asideKnee.x > 0.2 &&
      nclose(asideKnee.z, 0, 1e-9) &&
      vclose(
        mirroredKnee,
        { x: -asideKnee.x, y: asideKnee.y, z: asideKnee.z },
        1e-9,
      ),
  );

  // 4. The knee's fold stops a near target. The thigh takes the law of
  // cosines' place for 0.1 m, cos = 0.125 from the hip toward the front pole,
  // and the shank stops at its 135-degree flexion in the bend plane toward the
  // target, so the point lands short by a closed-form distance.
  const nearTarget: IAutoMovieVector3 = { x: 0, y: -0.1, z: 0 };
  const near = reach(knee, 0.4, nearTarget, TWO, { pole: front });
  const thigh: IAutoMovieVector3 = {
    x: 0,
    y: -0.125,
    z: Math.sqrt(1 - 0.125 * 0.125),
  };
  const nearKnee: IAutoMovieVector3 = AutoMovieEngineVector3.scale(thigh, 0.4);
  const toTarget: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    nearTarget,
    nearKnee,
  );
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      toTarget,
      AutoMovieEngineVector3.scale(
        thigh,
        AutoMovieEngineVector3.dot(toTarget, thigh),
      ),
    ),
  );
  const stopped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    nearKnee,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(thigh, Math.cos((135 * Math.PI) / 180)),
        AutoMovieEngineVector3.scale(inward, Math.sin((135 * Math.PI) / 180)),
      ),
      0.4,
    ),
  );
  TestValidator.predicate(
    "a knee its range stops short sits at 135 and leaves the closed-form residual",
    nclose(degrees(near.rotations[1]!), 135, 1e-9) &&
      vclose(frames(knee, near.rotations)[1]!.position, nearKnee, 1e-9) &&
      nclose(
        near.residual,
        AutoMovieEngineVector3.distance(stopped, nearTarget),
        1e-9,
      ),
  );

  // 4b. The span's two edges, each side. A target 1e-6 m past 0.8 m is left
  // with its 1e-6 m residual; unequal 0.45 and 0.35 m links reach a target
  // 1e-3 m outside their 0.1 m inner bound and leave one 1e-3 m inside it as
  // they were, the residual the rest point's distance.
  const beyond = reach(leg, 0.4, { x: 0, y: -0.800001, z: 0 }, TWO, {
    pole: front,
  });
  const uneven: IAutoMovieMotionChain.ILink[] = [
    link("thigh", FREE, 0),
    link("shank", FREE, 0.45),
  ];
  const outside = reach(uneven, 0.35, { x: 0, y: -0.101, z: 0 }, TWO, {
    pole: front,
  });
  const inside = reach(uneven, 0.35, { x: 0, y: -0.099, z: 0 }, TWO, {
    pole: front,
  });
  TestValidator.predicate(
    "the span's edges: past the far edge and inside the near edge are left, just within each is reached",
    nclose(beyond.residual, 1e-6, 1e-12) &&
      outside.residual < 1e-9 &&
      outside.span !== undefined &&
      nclose(outside.span.near, 0.1, 1e-12) &&
      inside.rotations.every(
        (q: IAutoMovieQuaternion): boolean => degrees(q) < 1e-9,
      ) &&
      nclose(inside.residual, 0.8 - 0.099, 1e-12),
  );

  // 5. FABRIK and CCD on a free three-link chain.
  const spine: IAutoMovieMotionChain.ILink[] = [
    link("a", FREE, 0),
    link("b", FREE, 0.3),
    link("c", FREE, 0.3),
  ];
  const off: IAutoMovieVector3 = { x: 0.3, y: -0.6, z: 0.1 };
  const fab = reach(spine, 0.3, off, {
    type: "fabrik",
    iterations: 64,
    tolerance: 1e-6,
  });
  const cyc = reach(spine, 0.3, off, {
    type: "ccd",
    iterations: 256,
    tolerance: 1e-6,
  });
  const past = reach(
    spine,
    0.3,
    { x: 0, y: -1, z: 0 },
    {
      type: "fabrik",
      iterations: 64,
      tolerance: 1e-6,
    },
  );
  const inLine: IAutoMovieVector3 = { x: 0, y: -0.6, z: 0 };
  const stuck = reach(spine, 0.3, inLine, {
    type: "fabrik",
    iterations: 64,
    tolerance: 1e-6,
  });
  const folded3 = reach(
    spine,
    0.3,
    inLine,
    { type: "fabrik", iterations: 64, tolerance: 1e-6 },
    { pole: { x: 0, y: -0.3, z: 1 } },
  );
  TestValidator.predicate(
    "FABRIK and CCD reach a target in range, leave one past the chain, and fold a straight chain only toward a pole",
    fab.residual <= 1e-6 &&
      cyc.residual <= 1e-6 &&
      past.rotations.every(
        (q: IAutoMovieQuaternion): boolean => degrees(q) < 1e-9,
      ) &&
      nclose(past.residual, 0.1, 1e-12) &&
      nclose(stuck.residual, 0.3, 1e-9) &&
      folded3.residual <= 1e-6 &&
      frames(spine, folded3.rotations)[1]!.position.z > 0,
  );

  // 6. Cones stop the bend.
  const stiff: IAutoMovieMotionChain.ILink[] = [
    link("a", cone(10), 0),
    link("b", cone(10), 0.3),
    link("c", cone(10), 0.3),
  ];
  const bent = reach(
    stiff,
    0.3,
    { x: 0.5, y: -0.4, z: 0 },
    {
      type: "fabrik",
      iterations: 64,
      tolerance: 1e-6,
    },
  );
  TestValidator.predicate(
    "links in cones stop within them and leave the residual",
    bent.rotations.every(
      (q: IAutoMovieQuaternion): boolean => degrees(q) <= 10 + 1e-9,
    ) &&
      bent.rotations.some((q: IAutoMovieQuaternion): boolean =>
        nclose(degrees(q), 10, 1e-9),
      ) &&
      bent.residual > 0.1,
  );

  // 7. An attitude kept, and one refused.
  // A quarter turn about +Z puts the tip's 0.3 m point along +X, so the tip's
  // origin must sit at (0, -0.5, 0), 0.5 m from the root: within the two
  // links before it.
  const facing: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  const side: IAutoMovieVector3 = { x: 0.3, y: -0.5, z: 0 };
  // A stiff tip slows FABRIK to a linear rate: 256 passes reach the
  // tolerance where 64 leave half a millimetre.
  const FAB: IAutoMovieMotionChainFabrik = {
    type: "fabrik",
    iterations: 256,
    tolerance: 1e-6,
  };
  // That origin lies on the hanging chain's own line, so a pole names the
  // side the two links fold to.
  const toward: IAutoMovieVector3 = { x: 1, y: -0.25, z: 0 };
  const kept = reach(spine, 0.3, side, FAB, { rotation: facing, pole: toward });
  const tipped: IAutoMovieMotionChain.ILink[] = [
    link("a", FREE, 0),
    link("b", FREE, 0.3),
    link("c", cone(5), 0.3),
  ];
  const refused = reach(tipped, 0.3, side, FAB, {
    rotation: facing,
    pole: toward,
  });
  TestValidator.predicate(
    "a reachable attitude is kept, and a refused one is reported as a miss",
    kept.residual <= 1e-6 &&
      kept.turn !== undefined &&
      kept.turn < 1e-6 &&
      refused.residual <= 1e-6 &&
      refused.turn !== undefined &&
      refused.turn > 1,
  );

  // 8. Determinism.
  const replay = AutoMovieEngineMotionChain.prepareReach({
    chain: stiff,
    point: { x: 0, y: -0.3, z: 0 },
    solver: FAB,
  });
  const replayGoal: AutoMovieEngineMotionChain.IReachGoal = {
    base: stiff.map((): IAutoMovieQuaternion => IDENTITY),
    parent: origin,
    target: side,
    rotation: facing,
  };
  const firstRead: string = JSON.stringify(replay(replayGoal));
  replay({ ...replayGoal, target: off });
  TestValidator.equals(
    "a prepared reach is independent of preceding reads",
    JSON.stringify(replay(replayGoal)),
    firstRead,
  );

  // 9. Refusals.
  const throws = (run: () => unknown): boolean => {
    try {
      run();
      return false;
    } catch (error) {
      return error instanceof RangeError;
    }
  };
  TestValidator.predicate(
    "malformed chains, budgets and bend planes throw",
    throws(() => reach([], 0.4, below, TWO)) &&
      throws(() =>
        AutoMovieEngineMotionChain.prepareReach({
          chain: leg,
          point: { x: 0, y: -0.4, z: 0 },
          solver: TWO,
        })({
          base: [IDENTITY],
          parent: origin,
          target: below,
        }),
      ) &&
      throws(() => reach(spine, 0.3, off, TWO)) &&
      throws(() =>
        reach(spine, 0.3, off, { type: "ccd", iterations: 0, tolerance: 1e-6 }),
      ) &&
      throws(() => reach(leg, 0, below, TWO, { pole: front })) &&
      throws(() =>
        reach(leg, 0.4, below, TWO, { pole: { x: 0, y: -2, z: 0 } }),
      ) &&
      throws(() => reach(leg, 0.4, below, TWO)),
  );

  checkPreparedGeometry();
}

/** Check that prepared reach geometry survives large translations and edits. */
function checkPreparedGeometry(): void {
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const segment: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const point: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const reach = AutoMovieEngineMotionChain.prepareReach({
    chain: [
      {
        link: "root",
        rest: { position: root, rotation },
        limit: { type: "free" },
      },
      {
        link: "tip",
        rest: { position: segment, rotation },
        limit: { type: "free" },
      },
    ],
    point,
    solver: { type: "twoBone" },
  });
  const translated: number = 2 ** 54;
  const goal: AutoMovieEngineMotionChain.IReachGoal = {
    base: [rotation, rotation],
    parent: { position: { x: translated, y: 0, z: 0 }, rotation },
    target: { x: translated + 8, y: 0, z: 0 },
  };
  const check = (): boolean => {
    const result = reach(goal);
    return (
      result.span?.near === 0 && result.span.far === 2 && result.residual === 8
    );
  };
  TestValidator.predicate(
    "two one-metre segments keep their span above world precision",
    check,
  );
  TestValidator.predicate(
    "a normal read reaches within the triangle",
    () =>
      reach({
        ...goal,
        parent: { position: root, rotation },
        target: { x: 1, y: 0, z: 0 },
        pole: { x: 0, y: 1, z: 0 },
      }).residual < 1e-12,
  );
  segment.x = 4;
  point.x = 5;
  TestValidator.predicate("authored geometry is bound once", check);
}
