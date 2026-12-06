import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A weighted aim carries the displaced ray through one pass.
 *
 * Scenarios:
 * 1. A two-link chain with a displaced aim ray uses half the root turn and
 *    points the final ray at the target. Default, explicit read budget, and
 *    read order agree.
 * 2. A quarter-weight correction through a half turn uses the declared up
 *    axis and advances by 45 degrees even with a negated base quaternion.
 * 3. A ray already inside the read tolerance keeps its articulation. Its
 *    link's twist limit still applies to the entry pose.
 * 4. A terminal hinge leaves a residual in a direction it cannot turn.
 *    A key can use a repeated fit to recover that turn at the root.
 * 5. A target on the ray origin or an articulation count mismatch is refused.
 */
export function test_engine_motion_chain_aim_pass(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const parent: IAutoMovieRigidTransform = {
    position: zero,
    rotation: identity,
  };
  const root: IAutoMovieMotionChain.ILink = {
    link: "root",
    rest: parent,
    limit: { type: "free" },
  };
  const tip: IAutoMovieMotionChain.ILink = {
    link: "tip",
    rest: { position: axis, rotation: identity },
    limit: { type: "free" },
  };
  const offset: IAutoMovieRigidTransform = {
    position: { x: 0.3, y: 0, z: 0 },
    rotation: identity,
  };
  const source: AutoMovieEngineMotionChain.IAimSource = {
    chain: [root, tip],
    axis,
    offset,
  };
  const goal: AutoMovieEngineMotionChain.IAimGoal = {
    base: [identity, identity],
    parent,
    target: { x: 2, y: 0, z: 2 },
    up,
  };
  const defaultAim: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
    AutoMovieEngineMotionChain.prepareAim(source);
  const readAim: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
    AutoMovieEngineMotionChain.prepareAim({
      ...source,
      solver: AutoMovieEngineMotionChain.AIM_READ,
    });
  const solved: IAutoMovieMotionChain.IAimResult = readAim(goal);
  const rootTurn: IAutoMovieQuaternion = solved.rotations[0]!;
  const tipTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    rootTurn,
    solved.rotations[1]!,
  );
  const rayOrigin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineQuaternion.rotateVector(rootTurn, tip.rest.position),
    AutoMovieEngineQuaternion.rotateVector(tipTurn, offset.position),
  );
  // At the root the ray is 0.3 m from the pivot and intersects the sphere
  // at asin(0.3 / sqrt(8)) off +Z. The first joint shares the resulting yaw.
  const rootYaw: number =
    (45 - (Math.asin(0.3 / Math.sqrt(8)) * 180) / Math.PI) / 2;
  const aboutUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(up);
  TestValidator.predicate(
    "one pass applies the analytic root share and meets the target",
    AutoMovieEngineMotionChain.AIM_READ.iterations === 1 &&
      qclose(rootTurn, aboutUp(rootYaw), 1e-12) &&
      solved.residual <= AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(tipTurn, axis),
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(goal.target, rayOrigin),
        ),
        1e-12,
      ),
  );
  readAim({ ...goal, target: { x: -2, y: 0, z: 2 } });
  for (const next of [readAim(goal), defaultAim(goal)])
    TestValidator.predicate(
      "the same cold inputs give the same rotations and residual",
      next.rotations.every((q, i): boolean =>
        qclose(q, solved.rotations[i]!, 1e-12),
      ) && nclose(next.residual, solved.residual, 1e-12),
    );

  const single: AutoMovieEngineMotionChain.IAimSource = { chain: [root], axis };
  const quarter: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
    AutoMovieEngineMotionChain.prepareAim({ ...single, weights: [0.25] });
  const behind: IAutoMovieMotionChain.IAimResult = quarter({
    parent,
    base: [{ x: 0, y: 0, z: 0, w: -1 }],
    target: { x: 0, y: 0, z: -2 },
    up,
  });
  TestValidator.predicate(
    "the declared up axis applies a quarter of a half turn",
    qclose(behind.rotations[0]!, aboutUp(45), 1e-12) &&
      nclose(behind.residual, 135, 1e-12),
  );

  const readSingle: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
    AutoMovieEngineMotionChain.prepareAim(single);
  const fine: IAutoMovieMotionChain.IAimResult = readSingle({
    parent,
    base: [identity],
    target: AutoMovieEngineQuaternion.rotateVector(aboutUp(0.25), axis),
  });
  TestValidator.predicate(
    "a ray already within angular refinement holds its base",
    qclose(fine.rotations[0]!, identity, 1e-12) &&
      nclose(fine.residual, 0.25, 1e-12),
  );

  const axes: NonNullable<IAutoMovieMotionChain.ILink["axes"]> = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: up,
    twist: axis,
  };
  const twistReader: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
    AutoMovieEngineMotionChain.prepareAim({
      axis,
      chain: [
        {
          ...root,
          axes,
          limit: { type: "cone", swing: 30, twist: { min: -10, max: 10 } },
        },
      ],
    });
  const aboutTip: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const untwisted: IAutoMovieMotionChain.IAimResult = twistReader({
    parent,
    base: [aboutTip(30)],
    target: axis,
  });
  TestValidator.predicate(
    "alignment preserves the aimed direction while admitting the base twist",
    qclose(untwisted.rotations[0]!, aboutTip(10), 1e-12) &&
      nclose(untwisted.residual, 0, 1e-12),
  );

  const hinge: IAutoMovieMotionChain.ILink = {
    link: "hinge",
    rest: parent,
    axes,
    limit: {
      type: "clinical",
      constraint: {
        flexion: { min: -30, max: 30 },
        abduction: null,
        twist: null,
      },
    },
  };
  const bounded: AutoMovieEngineMotionChain.IAimSource = {
    chain: [root, hinge],
    axis,
  };
  const side: AutoMovieEngineMotionChain.IAimGoal = {
    ...goal,
    target: { x: 2, y: 0, z: 0 },
  };
  const pass: IAutoMovieMotionChain.IAimResult =
    AutoMovieEngineMotionChain.prepareAim(bounded)(side);
  const fit: IAutoMovieMotionChain.IAimResult =
    AutoMovieEngineMotionChain.prepareAim({
      ...bounded,
      solver: {
        iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
        tolerance: AutoMovieEngineMotionChain.AIM_TOLERANCE,
      },
    })(side);
  TestValidator.predicate(
    "the terminal hinge leaves its yaw for a repeated key fit to recover",
    nclose(pass.residual, (90 * 30) / (180 + 30), 1e-9) &&
      qclose(pass.rotations[1]!, identity, 1e-12) &&
      fit.residual <= AutoMovieEngineMotionChain.AIM_TOLERANCE &&
      qclose(fit.rotations[1]!, identity, 1e-12),
  );

  TestValidator.error(
    "the origin of a displaced ray has no aim direction",
    () => readAim({ ...goal, target: { x: 0.3, y: 0, z: 1 } }),
  );
  TestValidator.error("each link needs one base articulation", () =>
    readAim({ ...goal, base: [identity] }),
  );
}
