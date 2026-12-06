import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomPath,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanContactFreedom,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";

/**
 * A path freedom (`IAutoMovieMotionContactFreedomPath`) resolves at a second
 * into the cylinder it is then, in closed form.
 *
 * On a run 0.6 m long along world +X through (0, 1, 0.5):
 *
 * 1. A contact 0.1 m along the run, held by a hand turned a quarter turn about +Y,
 *    resolves to a cylinder whose axis is the run's direction in the hand's
 *    frame, `conj(hand) X` = +Z, sliding 0.4 m back and 0.2 m ahead.
 * 2. A contact outside either end has all its slide toward the other end.
 * 3. A moving run turns a quarter turn about +Z, and the slide then follows +Y.
 * 4. Other freedoms pass through. A path cannot be projected before resolution.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the axis, the slide, the clamp at the ends, the turned run and the context's pass-through.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves fixed and moving path freedoms through the same public prepared reader.
 * @evidence contracts/development/testing.md#independent-expectations The slide is the contact's projection on the run against its half-length; a quarter turn about +Y takes +Z to +X, so its inverse takes +X to +Z.
 */
export async function test_motions_authoring_freedom_path(): Promise<void> {
  const run: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0.5 },
    rotation: IDENTITY,
  };
  const aboutZ: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [
        {
          subject: "run",
          points: {},
          frame: run,
          motion: (t: number): IAutoMovieRigidTransform => ({
            position: run.position,
            rotation: aboutZ(90 * t),
          }),
        },
      ],
    },
  );
  const path: IAutoMovieMotionContactFreedomPath = {
    type: "path",
    along: {
      type: "world",
      transform: run,
    },
    length: 0.6,
  };
  const quarter: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const fixed: AutoMovieMotionHumanContactFreedom.Read =
    AutoMovieMotionHumanContactFreedom.prepareAt(context, path);
  const moving: AutoMovieMotionHumanContactFreedom.Read =
    AutoMovieMotionHumanContactFreedom.prepareAt(context, {
      ...path,
      along: { type: "root", entity: "run" },
    });

  // 1. A contact on the run.
  const on: IAutoMovieMotionContactFreedom | undefined = fixed(
    0.3,
    { x: 0.1, y: 1.02, z: 0.5 },
    quarter,
  );
  TestValidator.predicate(
    "a contact on the run rolls about the run and slides to its ends",
    on?.type === "cylinder" &&
      vclose(on.axis, { x: 0, y: 0, z: 1 }, 1e-9) &&
      on.slide !== undefined &&
      nclose(on.slide!.back, 0.4, 1e-12) &&
      nclose(on.slide!.ahead, 0.2, 1e-12),
  );

  // 2. Beyond the far end.
  for (const [x, back, ahead] of [
    [0.5, 0.6, 0],
    [-0.5, 0, 0.6],
  ] as const) {
    const beyond: IAutoMovieMotionContactFreedom | undefined = fixed(
      0,
      { x, y: 1, z: 0.5 },
      IDENTITY,
    );
    TestValidator.predicate(
      `a contact beyond ${x} m along the run is held at its end`,
      beyond?.type === "cylinder" &&
        beyond.slide !== undefined &&
        nclose(beyond.slide.back, back, 1e-12) &&
        nclose(beyond.slide.ahead, ahead, 1e-12),
    );
  }

  // 3. A turned run.
  const upright: IAutoMovieMotionContactFreedom | undefined = moving(
    1,
    { x: 0, y: 0.9, z: 0.5 },
    IDENTITY,
  );
  const horizontal: IAutoMovieMotionContactFreedom | undefined = moving(
    0,
    { x: 0, y: 0.9, z: 0.5 },
    IDENTITY,
  );
  TestValidator.predicate(
    "a run turned upright slides along +Y",
    upright?.type === "cylinder" &&
      vclose(upright.axis, { x: 0, y: 1, z: 0 }, 1e-9) &&
      upright.slide !== undefined &&
      nclose(upright.slide.back, 0.2, 1e-12) &&
      nclose(upright.slide.ahead, 0.4, 1e-12) &&
      horizontal?.type === "cylinder" &&
      vclose(horizontal.axis, { x: 1, y: 0, z: 0 }, 1e-9) &&
      horizontal.slide !== undefined &&
      nclose(horizontal.slide.back, 0.3, 1e-12) &&
      nclose(horizontal.slide.ahead, 0.3, 1e-12),
  );

  // 4. Other freedoms and the resolution boundary.
  const slab: IAutoMovieMotionContactFreedom = {
    type: "slab",
    normal: { x: 0, y: 1, z: 0 },
  };
  TestValidator.predicate(
    "a limb-frame slab and absent freedom pass through",
    AutoMovieMotionHumanContactFreedom.prepareAt(context, slab)(
      0.3,
      run.position,
      IDENTITY,
    ) === slab &&
      AutoMovieMotionHumanContactFreedom.prepareAt(context)(
        0.3,
        run.position,
        IDENTITY,
      ) === undefined,
  );
  let refusal: unknown;
  try {
    AutoMovieMotionHumanContactFreedom.preparePoint(
      run.position,
      IDENTITY,
      path,
    );
  } catch (error) {
    refusal = error;
  }
  TestValidator.predicate(
    "preparing a projection refuses an unresolved run",
    refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "parameter" &&
      refusal.axis === "freedom.along" &&
      refusal.value === path.along,
  );
}

