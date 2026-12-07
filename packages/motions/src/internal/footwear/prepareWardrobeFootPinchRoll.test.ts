import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import { prepareWardrobeFootPinchRoll } from "./prepareWardrobeFootPinchRoll";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareWardrobeFootPinchRoll", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> =
    motionActionContext(body, {});
  const support: IAutoMovieMotionHumanPosture = context.entry.posture;
  const shoulder: IAutoMovieVector3 = preparePickUpPostureShoulder(
    context,
    "left",
  )(support);

  // A heel-wall precision pinch: outward normal +X, horizontal fingers -Z,
  // wrist 0.08 m in front of the pinch point (+Z) at y = 0.057 m.
  const pinch: IAutoMovieAffordance = {
    id: "heelLeft",
    kind: "handle",
    frame: {
      translation: { x: 0.0675, y: 0.057, z: -0.155 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
        x: 0,
        y: 0,
        z: 1,
      })(-90),
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    grip: "precision",
    aperture: 0.012,
  };
  const shoe: IAutoMovieRigidTransform = {
    position: { x: shoulder.x - 0.0675, y: 0, z: shoulder.z + 0.25 },
    rotation: IDENTITY,
  };
  const pivot: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
    shoe,
  )(pinch.frame.translation);
  const nominal: IAutoMovieMotionHumanHand.IWrist = {
    point: { x: pivot.x + 0.01, y: pivot.y, z: pivot.z + 0.08 },
    rotation: IDENTITY,
  };

  test("pivots the wrist upward toward the shoulder about the wall normal while keeping the pinch point fixed", () => {
    const roll: ReturnType<typeof prepareWardrobeFootPinchRoll> =
      prepareWardrobeFootPinchRoll(context, "left", pinch, {
        lowest: (): number => -0.02,
      });
    const turned: IAutoMovieMotionHumanHand.IWrist = roll(
      shoe,
      support,
      nominal,
    );

    assert.ok(turned.point.y > nominal.point.y + 0.05);
    assert.ok(
      AutoMovieEngineVector3.distance(turned.point, shoulder) <
        AutoMovieEngineVector3.distance(nominal.point, shoulder) - 0.04,
    );
    // The pinch point stays fixed in the hand frame across the pivot.
    const localBefore: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(nominal.rotation),
      AutoMovieEngineVector3.subtract(pivot, nominal.point),
    );
    const localAfter: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(turned.rotation),
      AutoMovieEngineVector3.subtract(pivot, turned.point),
    );
    assert.ok(AutoMovieEngineVector3.distance(localBefore, localAfter) < 1e-12);
    // Outward X component along the wall normal is unchanged.
    assert.ok(Math.abs(turned.point.x - nominal.point.x) < 1e-12);
  });

  test("clamps the pivot angle so the hand envelope clears the floor plane", () => {
    // A long finger envelope along local -Z dips downward as the hand pitches.
    const roll: ReturnType<typeof prepareWardrobeFootPinchRoll> =
      prepareWardrobeFootPinchRoll(context, "left", pinch, {
        lowest: (rotation: IAutoMovieQuaternion): number => {
        const tip: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rotation,
          { x: 0, y: 0, z: -0.14 },
        );
        return Math.min(0, tip.y);
      },
    });
    const turned: IAutoMovieMotionHumanHand.IWrist = roll(
      shoe,
      support,
      nominal,
    );
    const tipWorld: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      turned.point,
      AutoMovieEngineQuaternion.rotateVector(turned.rotation, {
        x: 0,
        y: 0,
        z: -0.14,
      }),
    );

    assert.ok(turned.point.y > nominal.point.y);
    assert.ok(
      tipWorld.y >= shoe.position.y + AutoMovieEngineFilmTolerance.RIGID - 1e-6,
    );
  });

  test("returns the nominal wrist unchanged when the wrist sits on the pinch axis", () => {
    const onAxis: IAutoMovieMotionHumanHand.IWrist = {
      point: { x: pivot.x + 0.01, y: pivot.y, z: pivot.z },
      rotation: IDENTITY,
    };
    const roll: ReturnType<typeof prepareWardrobeFootPinchRoll> =
      prepareWardrobeFootPinchRoll(context, "left", pinch, {
        lowest: (): number => 0,
      });

    assert.equal(roll(shoe, support, onAxis), onAxis);
  });

  test("does one-shot shoulder setup and runs zero bisection on clear frames across N=10 and N=200 calls", () => {
    function measure(sampleCount: number): readonly [number, number] {
      let lowestCalls: number = 0;
      const roll: ReturnType<typeof prepareWardrobeFootPinchRoll> =
        prepareWardrobeFootPinchRoll(context, "left", pinch, {
          lowest: (): number => {
            ++lowestCalls;
            return -0.02;
          },
        });
      const prepCalls: number = lowestCalls;
      for (let i: number = 0; i < sampleCount; ++i)
        roll(shoe, support, nominal);
      return [prepCalls, lowestCalls];
    }

    const [prep10, total10]: readonly [number, number] = measure(10);
    const [prep200, total200]: readonly [number, number] = measure(200);
    assert.equal(prep10, 0);
    assert.equal(prep200, 0);
    // Clear frames need exactly one floor check each with zero bisection iterations.
    assert.equal(total10, 10);
    assert.equal(total200, 200);

    // A floor-clamped frame bounds its envelope reads to the bracket check plus bisection steps.
    let clampedReads: number = 0;
    const clampedRoll: ReturnType<typeof prepareWardrobeFootPinchRoll> =
      prepareWardrobeFootPinchRoll(context, "left", pinch, {
        lowest: (rotation: IAutoMovieQuaternion): number => {
          ++clampedReads;
          const tip: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
            rotation,
            { x: 0, y: 0, z: -0.14 },
          );
          return Math.min(0, tip.y);
        },
      });
    clampedRoll(shoe, support, nominal);
    const maxReads: number =
      2 + Math.ceil(Math.log2(180 / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE));
    assert.ok(clampedReads >= 2 && clampedReads <= maxReads, `clampedReads=${clampedReads}`);
  });
});
