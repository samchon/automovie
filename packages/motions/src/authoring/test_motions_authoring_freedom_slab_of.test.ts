import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanContactFreedom,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Resolve a named slab normal and spin preference in the limb's frame.
 *
 * Scenarios:
 *
 * 1. The world's up, held by a hand turned a quarter turn about +Z, is +X in the
 *    hand: the quarter turn takes +X to +Y, so its inverse takes +Y to +X.
 * 2. A prop turns a quarter turn about +X in one second. The same normal
 *    becomes the world's +Z, which the hand's turn about +Z leaves alone.
 * 3. The reader preserves the spin range and preference without another frame
 *    reference. Direct geometry requires frame resolution first.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the frame, direction, spin and unresolved refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Samples the public prepared resolver with fixed and moving frames and reads the resulting turn axis.
 * @evidence contracts/development/testing.md#independent-expectations The inverse hand quarter turn carries world +Y to +X and keeps world +Z. The moving frame observes the authored film seconds exactly.
 */
export async function test_motions_authoring_freedom_slab_of(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const reads: number[] = [];
  const aboutX: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const world: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const fixture: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      offset: 2,
      props: [
        {
          subject: "plate",
          points: {},
          frame: world,
          motion(t: number): IAutoMovieRigidTransform {
            reads.push(t);
            return { ...world, rotation: aboutX(90 * (t - 2)) };
          },
        },
      ],
    },
  );
  let binds: number = 0;
  const context: IAutoMovieMotionHumanActionContext = {
    ...fixture,
    prop(subject: string): IAutoMovieMotionHumanPropReader {
      ++binds;
      return fixture.prop(subject);
    },
  };
  const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    { x: 0, y: 0, z: 1 },
  )(90);
  const contact: IAutoMovieVector3 = { x: 0, y: 1, z: 0.4 };
  const slab: IAutoMovieMotionContactFreedomSlab = {
    type: "slab",
    normal: { x: 0, y: 1, z: 0 },
    turn: { from: -30, to: 45 },
    bias: 10,
  };
  const named: IAutoMovieMotionContactFreedomSlab = {
    ...slab,
    of: { type: "root", entity: "plate" },
  };
  const moving: AutoMovieMotionHumanContactFreedom.Read =
    AutoMovieMotionHumanContactFreedom.prepareAt(context, named);
  const atWorld: AutoMovieMotionHumanContactFreedom.Read =
    AutoMovieMotionHumanContactFreedom.prepareAt(context, {
      ...slab,
      of: { type: "world", transform: world },
    });
  const atTurnedWorld: AutoMovieMotionHumanContactFreedom.Read =
    AutoMovieMotionHumanContactFreedom.prepareAt(context, {
      ...slab,
      of: { type: "world", transform: { ...world, rotation: aboutX(90) } },
    });
  TestValidator.equals("preparation samples no moving frame", reads, []);
  assertSlab("world", atWorld(0, contact, hand), { x: 1, y: 0, z: 0 });
  assertSlab("turned world", atTurnedWorld(0, contact, hand), {
    x: 0,
    y: 0,
    z: 1,
  });
  assertSlab("moving plate at local 1", moving(1, contact, hand), {
    x: 0,
    y: 0,
    z: 1,
  });
  assertSlab("moving plate at local 0", moving(0, contact, hand), {
    x: 1,
    y: 0,
    z: 0,
  });
  TestValidator.equals(
    "one frame sample per read at film seconds",
    reads,
    [3, 2],
  );

  TestValidator.equals("the shared frame reader binds the prop once", binds, 1);
  let refusal: unknown;
  try {
    AutoMovieMotionHumanContactFreedom.prepareRotation(named);
  } catch (error) {
    refusal = error;
  }
  TestValidator.predicate(
    "preparing a projection refuses an unresolved slab",
    refusal instanceof AutoMovieMotionHumanRefusal &&
      refusal.kind === "parameter" &&
      refusal.axis === "freedom.of" &&
      refusal.value === named.of,
  );

  function assertSlab(
    label: string,
    freedom: IAutoMovieMotionContactFreedom | undefined,
    normal: IAutoMovieVector3,
  ): void {
    TestValidator.predicate(
      `${label}: the named frame's normal is read in the hand`,
      freedom?.type === "slab" &&
        freedom.of === undefined &&
        vclose(freedom.normal, normal, 1e-9),
    );
    const axis: AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined =
      AutoMovieMotionHumanContactFreedom.turnAxis(freedom);
    TestValidator.predicate(
      `${label}: the fit reads the same normal, bounds and preference`,
      axis !== undefined &&
        vclose(axis.axis, normal, 1e-9) &&
        axis.from === -30 &&
        axis.to === 45 &&
        axis.start === 10,
    );
  }
}
