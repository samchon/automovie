import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { prepareHumanFitTargetsFrame } from "./prepareHumanFitTargetsFrame";

const ID = AutoMovieEngineQuaternion.identity();

describe("prepareHumanFitTargetsFrame", () => {
  test("passes through unanchored world readings and expresses points in fixed or bone-anchored frames", () => {
    const quarterY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const bones: (IAutoMovieResolvedBone | undefined)[] = [];
    bones[AutoMovieEngineBoneIndex.chest] = {
      bone: "chest",
      worldPosition: { x: 1, y: 1, z: 0 },
      worldRotation: quarterY,
      localRotation: ID,
    };
    const reading: IHumanFitTargetsReading = {
      points: [{ x: 1, y: 1.5, z: 2 }],
      turns: [quarterY],
      bones: bones as IAutoMovieResolvedBones,
    };

    // Unanchored, no frame: returns reading point/turn verbatim.
    const world = prepareHumanFitTargetsFrame(
      { bone: "rightHand", goal: { x: 0, y: 0, z: 0 } },
      0,
    )(reading);
    assert.ok(vclose(world.point, { x: 1, y: 1.5, z: 2 }, 1e-12));
    assert.equal(world.turn, quarterY);
    assert.equal(world.anchor, undefined);

    // Fixed frame at (1, 1, 0) rotated +90 deg about +Y:
    // delta = (0, 0.5, 2); R^-1(-90 deg about Y) maps +Z -> -X, so local = (-2, 0.5, 0).
    const fixed = prepareHumanFitTargetsFrame(
      {
        bone: "rightHand",
        goal: { x: 0, y: 0, z: 0 },
        frame: { position: { x: 1, y: 1, z: 0 }, rotation: quarterY },
      },
      0,
    )(reading);
    assert.ok(vclose(fixed.point, { x: -2, y: 0.5, z: 0 }, 1e-12));

    // Bone-anchored on chest (same pose as fixed frame above): identical local point.
    const anchored = prepareHumanFitTargetsFrame(
      { bone: "rightHand", goal: { x: 0, y: 0, z: 0 }, on: "chest" },
      0,
    )(reading);
    assert.ok(vclose(anchored.point, { x: -2, y: 0.5, z: 0 }, 1e-12));
    assert.ok(anchored.anchor !== undefined);

    // Missing anchor bone throws clearly.
    const missing = prepareHumanFitTargetsFrame(
      { bone: "rightHand", goal: { x: 0, y: 0, z: 0 }, on: "head" },
      0,
    );
    assert.throws(() => missing(reading), /Target anchor head is absent/);
  });
});
