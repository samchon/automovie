import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import { prepareHumanFitBalanceAt } from "./prepareHumanFitBalanceAt";

describe("prepareHumanFitBalanceAt", () => {
  function bonesAt(places: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>>): IAutoMovieResolvedBone[] {
    const bones: IAutoMovieResolvedBone[] = [];
    for (const [bone, worldPosition] of Object.entries(places) as [AutoMovieHumanoidBone, IAutoMovieVector3][])
      bones[AutoMovieEngineBoneIndex[bone]] = {
        bone,
        localRotation: { x: 0, y: 0, z: 0, w: 1 },
        worldPosition,
        worldRotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    return bones;
  }
  const com: IAutoMovieVector3 = { x: 0.5, y: 1, z: 0.25 };

  test("measures from the fixed anchor when no rider moves the base", () => {
    const reading: IHumanFitBalanceReading = {
      com,
      anchors: [{ x: 0, z: 0 }],
      normals: [{ x: 0, z: 1 }],
      inside: [0.25],
    };
    assert.equal(prepareHumanFitBalanceAt(reading, 0)([], com), 0.25);
    assert.equal(prepareHumanFitBalanceAt(reading, 0)([], { x: 9, y: 0, z: -1 }), -1);
  });

  // The feet's rider points sit 0.1 m ahead of their bones.
  const reading: IHumanFitBalanceReading = {
    com,
    anchors: [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }, { x: 1, z: 0 }],
    normals: [{ x: 0, z: 1 }, { x: 0, z: -1 }, { x: 1, z: 0 }, { x: -1, z: 0 }],
    inside: [0.25, -0.25, 0.5, 0.5],
    riders: [
      { bone: "leftFoot", local: { x: 0, y: 0, z: 0.1 }, world: { x: 0, y: 0, z: 0 } },
      { bone: "rightFoot", local: { x: 0, y: 0, z: 0.1 }, world: { x: 1, y: 0, z: 0 } },
    ],
    through: [
      { kind: "side", p: 0, q: 1 },
      { kind: "side", p: 0, q: 1 },
      { kind: "cap", p: 0, q: 1 },
      { kind: "cap", p: 1, q: 0 },
    ],
  };

  test("reads each side and cap from where the riders' bones now carry them", () => {
    // Both feet as recorded: the readings equal the fixed half-planes'.
    const still = bonesAt({ leftFoot: { x: 0, y: 0, z: -0.1 }, rightFoot: { x: 1, y: 0, z: -0.1 } });
    reading.inside.forEach((inside: number, k: number): void => {
      assert.ok(Math.abs(prepareHumanFitBalanceAt(reading, k)(still, com) - inside) < 1e-15);
    });
    // The right foot steps 1 m further along x: the far cap moves with it.
    const stepped = bonesAt({ leftFoot: { x: 0, y: 0, z: -0.1 }, rightFoot: { x: 2, y: 0, z: -0.1 } });
    assert.ok(Math.abs(prepareHumanFitBalanceAt(reading, 3)(stepped, com) - 1.5) < 1e-15);
    // Both feet move 0.25 m forward: the centre now lies on the side line.
    const forward = bonesAt({ leftFoot: { x: 0, y: 0, z: 0.15 }, rightFoot: { x: 1, y: 0, z: 0.15 } });
    assert.ok(Math.abs(prepareHumanFitBalanceAt(reading, 0)(forward, com)) < 1e-15);
    assert.ok(Math.abs(prepareHumanFitBalanceAt(reading, 1)(forward, com)) < 1e-15);
  });

  test("reads a point base as the distance along its normal from the rider", () => {
    const point: IHumanFitBalanceReading = {
      com,
      anchors: [{ x: 0, z: 0 }],
      normals: [{ x: 1, z: 0 }],
      inside: [0.5],
      riders: [{ bone: "leftFoot", local: { x: 0, y: 0, z: 0 }, world: { x: 0, y: 0, z: 0 } }],
      through: [{ kind: "point", p: 0, q: 0 }],
    };
    assert.equal(prepareHumanFitBalanceAt(point, 0)(bonesAt({ leftFoot: { x: 0.2, y: 0, z: 5 } }), com), 0.3);
  });
});
