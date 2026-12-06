import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAssembleCostumeArmourWearer } from "./IAssembleCostumeArmourWearer";
import { createCostumeCuirassArchetype } from "./createCostumeCuirassArchetype";
import { segmentCostumeArmour } from "./segmentCostumeArmour";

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

const JOINTS: readonly (readonly [AutoMovieHumanoidBone, IAutoMovieVector3])[] = [
  ["head", { x: 0, y: 1.55, z: 0.01 }],
  ["chest", { x: 0.01, y: 1.3, z: 0.02 }],
  ["leftLowerArm", { x: 0.45, y: 1.45, z: 0 }],
  ["leftHand", { x: 0.72, y: 1.45, z: 0 }],
  ["leftMiddleProximal", { x: 0.82, y: 1.45, z: 0 }],
  ["leftLowerLeg", { x: 0.1, y: 0.5, z: 0 }],
  ["leftFoot", { x: 0.1, y: 0.08, z: 0 }],
];

function wearer(): IAssembleCostumeArmourWearer {
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  for (const [bone, at] of JOINTS) rest[AutoMovieEngineBoneIndex[bone]] = at;
  return { rest, bones: [], measure: MEASURE };
}

function axis(frame: IAutoMovieTransform, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, local);
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

describe("segmentCostumeArmour", (): void => {
  const model: ReturnType<typeof createCostumeCuirassArchetype> =
    createCostumeCuirassArchetype({ id: "cuirass" });

  test("centres a helmet midway from the head joint to the vertex", (): void => {
    const frame: IAutoMovieTransform = segmentCostumeArmour("head", wearer(), model);
    assert.ok(vclose(frame.translation, { x: 0, y: (1.55 + 1.75) / 2, z: 0.01 }));
    assert.ok(vclose(axis(frame, UP), UP));
    assert.ok(vclose(axis(frame, FRONT), FRONT));
  });

  test("hangs a trunk piece its own half height below the shoulders, over the chest joint", (): void => {
    const height: number | undefined = model.dimensions.height;
    assert.ok(height !== undefined);
    const frame: IAutoMovieTransform = segmentCostumeArmour("chest", wearer(), model);
    assert.ok(vclose(frame.translation, { x: 0.01, y: 1.45 - height / 2, z: 0.02 }));
    assert.ok(vclose(axis(frame, UP), UP));
  });

  test("centres a forearm piece between elbow and wrist, +Y toward the elbow", (): void => {
    const frame: IAutoMovieTransform = segmentCostumeArmour(
      "leftLowerArm",
      wearer(),
      model,
    );
    assert.ok(vclose(frame.translation, { x: 0.585, y: 1.45, z: 0 }));
    assert.ok(vclose(axis(frame, UP), { x: -1, y: 0, z: 0 }));
    assert.ok(vclose(axis(frame, FRONT), FRONT));
  });

  test("centres a gauntlet half the hand from the wrist toward the middle finger", (): void => {
    const frame: IAutoMovieTransform = segmentCostumeArmour("leftHand", wearer(), model);
    assert.ok(vclose(frame.translation, { x: 0.72 + 0.19 / 2, y: 1.45, z: 0 }));
    assert.ok(vclose(axis(frame, UP), { x: -1, y: 0, z: 0 }));
  });

  test("centres a greave between knee and ankle, +Y up the shank", (): void => {
    const frame: IAutoMovieTransform = segmentCostumeArmour(
      "leftLowerLeg",
      wearer(),
      model,
    );
    assert.ok(vclose(frame.translation, { x: 0.1, y: 0.29, z: 0 }));
    assert.ok(vclose(axis(frame, UP), UP));
    assert.ok(vclose(axis(frame, FRONT), FRONT));
  });
});
