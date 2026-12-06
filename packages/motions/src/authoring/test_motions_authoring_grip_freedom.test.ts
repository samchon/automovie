import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * `AutoMovieMotionHumanGrip.freedom` reads the freedom a gripping hand has from
 * the affordance alone, in the hand's rest frame.
 *
 * Scenarios:
 *
 * 1. A round handle 0.4 m long in its own power grip gives, for either hand, a
 *    cylinder with a unit axis and an even slide each way, short of half the
 *    handle.
 * 2. The same handle with the prop turned and moved gives the same freedom,
 *    since the hand and the affordance turn together.
 * 3. A hook grip on the handle gives a hook whose bar may lie 45 degrees off
 *    square; a precision grip holds the whole frame.
 * 4. A table top with no grip kind of its own gives a slab whose unit normal
 *    is free the whole way round.
 * 5. A site that names no prop, and an affordance the prop does not declare,
 *    are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States each affordance and grip the owner reads and every refusal it makes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner on a recorded body's two hands and an authored prop with collider shapes, at two prop poses.
 * @evidence contracts/development/testing.md#independent-expectations The slide is bounded by the declared length, the pose invariance by comparing two prop frames, the hook's bound by the cited 45 degrees, and the variants by the affordance kinds alone.
 */
export async function test_motions_authoring_grip_freedom(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const Q: typeof AutoMovieEngineQuaternion = AutoMovieEngineQuaternion;
  const V: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  const handle: IAutoMovieAffordance = testAffordance(
    "handle",
    "handle",
    { x: 0.1, y: 0.2, z: 0 },
    { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    { grip: "power", aperture: 0.03, symmetry: "round", length: 0.4 },
  );
  const top: IAutoMovieAffordance = testAffordance(
    "top",
    "surface",
    { x: 0, y: 0.4, z: 0 },
    Q.identity(),
    {},
  );
  function prop(frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanProp {
    return {
      subject: "crate",
      frame,
      points: {},
      affordances: [handle, top],
      shapes: [
        {
          id: "handle",
          kind: "box",
          material: "wood",
          transform: {
            position: handle.frame.translation,
            rotation: Q.identity(),
          },
          halfExtents: { x: 0.015, y: 0.2, z: 0.015 },
        },
        {
          id: "top",
          kind: "box",
          material: "wood",
          transform: { position: top.frame.translation, rotation: Q.identity() },
          halfExtents: { x: 0.3, y: 0.01, z: 0.2 },
        },
      ],
    };
  }
  const still: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0.8, z: 0.4 },
    rotation: Q.identity(),
  };
  const turned: IAutoMovieRigidTransform = {
    position: { x: -0.3, y: 1.1, z: 0.5 },
    rotation: Q.prepareAxisAngle(V.normalize({ x: 0.2, y: 1, z: -0.1 }))(40),
  };
  function context(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanActionContext {
    return motionActionContext(body, {}, { props: [prop(frame)] });
  }
  const freedom = (
    frame: IAutoMovieRigidTransform,
    side: AutoMovieHumanSide,
    site: string,
    grip?: "hook" | "precision",
  ): IAutoMovieMotionContactFreedom =>
    AutoMovieMotionHumanGrip.freedom(context(frame), {
      target: { type: "site", entity: "crate", site },
      side,
      ...(grip === undefined ? {} : { grip }),
    });

  // 1. and 2. A power grip on the round handle, at two prop poses.
  let cylinder: boolean = true;
  let invariant: boolean = true;
  for (const side of ["left", "right"] as const) {
    const held: IAutoMovieMotionContactFreedom = freedom(still, side, "handle");
    cylinder &&=
      held.type === "cylinder" &&
      nclose(V.length(held.axis), 1, 1e-12) &&
      held.slide !== undefined &&
      nclose(held.slide.back, held.slide.ahead, 0) &&
      held.slide.back > 0 &&
      held.slide.back < 0.2;
    const moved: IAutoMovieMotionContactFreedom = freedom(
      turned,
      side,
      "handle",
    );
    invariant &&=
      held.type === "cylinder" &&
      moved.type === "cylinder" &&
      V.length(V.subtract(held.axis, moved.axis)) < 1e-9 &&
      JSON.stringify(held.slide) === JSON.stringify(moved.slide);
  }
  TestValidator.predicate(
    "a power grip on a round handle slides evenly along a unit axis, short of half its length",
    cylinder,
  );
  TestValidator.predicate(
    "the freedom is the same however the prop is placed",
    invariant,
  );

  // 3. A hook and a precision grip on the same handle.
  const hook: IAutoMovieMotionContactFreedom = freedom(
    still,
    "right",
    "handle",
    "hook",
  );
  TestValidator.predicate(
    "a hook grip lets the bar lie 45 degrees off square",
    hook.type === "hook" && hook.diagonal === 45,
  );
  TestValidator.predicate(
    "a precision grip holds the whole frame",
    freedom(still, "right", "handle", "precision").type === "fixed",
  );
  for (const [kind, explicitFixed, axialRoll] of [
    ["power", false, true],
    ["power", true, false],
    ["precision", false, false],
    ["hook", false, false],
  ] as const) {
    const entered = context(still);
    const phases = AutoMovieMotionHumanPhases.of(entered, {
      approach: 0.6,
      hold: 0.5,
    });
    const take = AutoMovieMotionHumanGrip.on(entered, {
      phases,
      target: { type: "site", entity: "crate", site: "handle" },
      side: "right",
      time: "contact",
      grip: kind,
      ...(explicitFixed ? { freedom: { type: "fixed" as const } } : {}),
    });
    TestValidator.equals(
      `acquisition records the ${kind} grip on the round handle`,
      take.holds.map(({ site, grip, axialRoll }) => ({ site, grip, axialRoll })),
      [{ site: "handle", grip: kind, axialRoll }],
    );
  }

  // 4. A flat palm on a table top.
  const slab: IAutoMovieMotionContactFreedom = freedom(still, "left", "top");
  TestValidator.predicate(
    "a table top gives a slab free the whole way round about a unit normal",
    slab.type === "slab" &&
      nclose(V.length(slab.normal), 1, 1e-12) &&
      slab.turn === undefined,
  );

  // 5. Refusals.
  TestValidator.predicate(
    "a site that names no prop is refused",
    throwsError(
      () =>
        AutoMovieMotionHumanGrip.freedom(context(still), {
          target: { type: "site", site: "handle" },
          side: "left",
        }),
      "names no prop",
    ),
  );
  TestValidator.predicate(
    "an affordance the prop does not declare is refused, naming it",
    throwsError(() => freedom(still, "left", "lid"), "lid"),
  );
}
