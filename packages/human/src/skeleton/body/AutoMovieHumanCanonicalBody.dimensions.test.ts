import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanArmConstruction } from "../../generation/anatomy/AutoMovieHumanArmConstruction";
import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanFootConstruction } from "../../generation/foot/sole/AutoMovieHumanFootConstruction";
import { F_AVERAGE } from "../../internal/test/people/F_AVERAGE";
import { M_AVERAGE } from "../../internal/test/people/M_AVERAGE";
import { AutoMovieHumanCanonicalBody } from "./AutoMovieHumanCanonicalBody";

/** The two public predictors return world millimetres at unit scale. */
function predictions(params: IAutoMovieHumanParameters): Required<
  Pick<IAutoMovieHumanExtremityDimensions, "hands" | "feet">
> {
  const body: IAutoMovieHumanBodyMeasures = AutoMovieHumanBodyAnatomy.resolve(params);
  const hand: IAutoMovieHumanHandMeasures = AutoMovieHumanArmConstruction.expected(
    body.stature, body.handCircumference, body.sex, 1,
  );
  const foot: IAutoMovieHumanFootFrame.IDimensions = AutoMovieHumanFootConstruction.expected(
    body.stature, body.sex === "female" ? 1 : -1, 1,
  );
  const fingers: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"] = {
    handLength: hand.length, palmLength: hand.palm, handBreadth: hand.breadth, thumbLength: hand.thumb,
  };
  const toes: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] = {
    footLength: foot.length, footBreadth: foot.breadth, ankleHeight: foot.ankle,
  };
  return {
    hands: { left: fingers, right: { ...fingers } },
    feet: { left: toes, right: { ...toes } },
  };
}

// A picometre in world units covers the round trip through the rigid bind.
const MM: number = 1e-9;

test("omitted extremities and the corresponding explicit dimensions agree across public limb readers", (): void => {
  for (const person of [F_AVERAGE, M_AVERAGE]) {
    const params: IAutoMovieHumanParameters = { ...person.params, extremities: undefined };
    const dimensions: ReturnType<typeof predictions> = predictions(params);
    const explicit: IAutoMovieHumanParameters = { ...params, extremities: dimensions };
    for (const input of [params, explicit]) {
      const limbs: IAutoMovieHumanBodyLaw.ILimbInputs = AutoMovieHumanBodyLaw.limbInputs(input);
      const feet: typeof limbs.feet = AutoMovieHumanBodyLaw.footDimensions(input);
      for (const side of ["left", "right"] as const) {
        const arm: IAutoMovieHumanHandMeasures = limbs.arms[side];
        const hand: typeof dimensions.hands.left = dimensions.hands[side];
        assert.ok(nclose(arm.length, hand.handLength, MM));
        assert.ok(nclose(arm.breadth, hand.handBreadth, MM));
        assert.ok(nclose(arm.palm, hand.palmLength, MM));
        assert.ok(nclose(arm.thumb, hand.thumbLength, MM));
        for (const foot of [feet[side], limbs.feet[side]]) {
          assert.ok(nclose(foot.length, dimensions.feet[side].footLength, MM));
          assert.ok(nclose(foot.breadth, dimensions.feet[side].footBreadth, MM));
          assert.ok(nclose(foot.ankle, dimensions.feet[side].ankleHeight, MM));
        }
      }
    }
    dimensions.feet.right.footLength += 7;
    dimensions.feet.left.footBreadth += 3;
    const changed: IAutoMovieHumanBodyLaw.ILimbInputs = AutoMovieHumanBodyLaw.limbInputs(explicit);
    const replay: typeof changed.feet = AutoMovieHumanBodyLaw.footDimensions(params);
    assert.ok(nclose(changed.feet.right.length - replay.right.length, 7, MM));
    assert.ok(nclose(changed.feet.left.breadth - replay.left.breadth, 3, MM));
    assert.ok(nclose(changed.feet.left.length, replay.left.length, MM));
    assert.ok(nclose(changed.feet.right.breadth, replay.right.breadth, MM));
  }
});

/** Walk the articulated centre line so that wrist convention cancels in differences. */
function handRun(body: IAutoMovieHumanCanonicalBody.IBody, side: "left" | "right"): number {
  const points: [number, number, number][] = [];
  for (const part of ["Hand", "MiddleProximal", "MiddleIntermediate", "MiddleDistal"]) {
    const joint: IAutoMovieHumanCanonicalBody.IJoint | undefined = body.joints.find(
      (row: IAutoMovieHumanCanonicalBody.IJoint): boolean => row.bone === side + part,
    );
    assert.ok(joint);
    points.push(joint.position);
    if (part === "MiddleDistal") {
      assert.ok(joint.tip);
      points.push(joint.tip);
    }
  }
  let metres: number = 0;
  for (let i: number = 1; i < points.length; ++i) {
    const [x, y, z] = points[i - 1]!;
    const [a, b, c] = points[i]!;
    metres += Math.hypot(a - x, b - y, c - z);
  }
  return metres * 1000;
}

test("an explicit one-sided hand edit reaches the canonical skeleton and preserves the other hand", (): void => {
  const params: IAutoMovieHumanParameters = { ...F_AVERAGE.params, extremities: undefined };
  const dimensions: ReturnType<typeof predictions> = predictions(params);
  function prepare(extremities?: IAutoMovieHumanExtremityDimensions): IAutoMovieHumanCanonicalBody.IBody {
    return AutoMovieHumanCanonicalBody.prepare(
      { ...params, extremities }, { id: "comparison", mass: F_AVERAGE.mass },
    );
  }
  const predicted: IAutoMovieHumanCanonicalBody.IBody = prepare();
  const measured: IAutoMovieHumanCanonicalBody.IBody = prepare(dimensions);
  const changed: IAutoMovieHumanCanonicalBody.IBody = prepare({
    ...dimensions,
    hands: {
      ...dimensions.hands,
      left: { ...dimensions.hands.left, handLength: dimensions.hands.left.handLength + 6 },
    },
  });
  for (const side of ["left", "right"] as const) {
    const original: number = handRun(predicted, side);
    assert.ok(nclose(handRun(measured, side), original, MM));
    assert.ok(nclose(handRun(changed, side) - original, side === "left" ? 6 : 0, MM));
  }
  for (const body of [predicted, measured, changed])
    assert.ok(nclose(body.anthropometry.handBreadth * 1000, dimensions.hands.left.handBreadth, MM));
});
