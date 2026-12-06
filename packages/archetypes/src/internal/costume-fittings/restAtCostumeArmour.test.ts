import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieBodyMeasure, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import { restAtCostumeArmour } from "./restAtCostumeArmour";

const MEASURE: IAutoMovieBodyMeasure = {
  stature: 1.75,
  mass: 75,
  hipHeight: 0.92,
  hipHalfWidth: 0.09,
  waistHeight: 1.05,
  chestHeight: 1.3,
  neckHeight: 1.5,
  headHeight: 1.55,
  eyeHeight: 1.63,
  headRadius: 0.1,
  shoulderHeight: 1.45,
  shoulderHalfWidth: 0.2,
  upperArm: 0.3,
  forearm: 0.27,
  hand: 0.19,
  thigh: 0.45,
  shank: 0.42,
  ankleHeight: 0.08,
  footLength: 0.26,
  heel: 0.05,
  footBreadth: 0.1,
  handBreadth: 0.085,
  chestDepth: 0.24,
  chestBreadth: 0.34,
  upperArmRadius: 0.05,
  forearmRadius: 0.04,
  thighRadius: 0.08,
  shankRadius: 0.05,
};

function wearer(head: IAutoMovieVector3): IAssembleCostumeArmourWearer {
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  rest[AutoMovieEngineBoneIndex.head] = head;
  return { rest, bones: [], measure: MEASURE };
}

describe("restAtCostumeArmour", (): void => {
  test("reads the joint's rest position by its bone index", (): void => {
    const head: IAutoMovieVector3 = { x: 0.01, y: 1.55, z: 0.02 };
    assert.equal(restAtCostumeArmour(wearer(head), "head"), head);
  });

  test("refuses a body without the joint, naming the bone", (): void => {
    assert.throws(
      (): void => {
        restAtCostumeArmour(wearer({ x: 0, y: 1.55, z: 0 }), "leftHand");
      },
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.axis === "body" &&
        error.value === "leftHand",
    );
  });
});
