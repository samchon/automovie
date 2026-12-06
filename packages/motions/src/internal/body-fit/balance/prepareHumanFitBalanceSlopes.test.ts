import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import { prepareHumanFitBalanceAt } from "./prepareHumanFitBalanceAt";
import { prepareHumanFitBalanceSlopes } from "./prepareHumanFitBalanceSlopes";

describe("prepareHumanFitBalanceSlopes", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const slopes = prepareHumanFitBalanceSlopes(body);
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
  const com: IAutoMovieVector3 = { x: 0.3, y: 1, z: 0.2 };
  const reading: IHumanFitBalanceReading = {
    com,
    anchors: [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }, { x: 1, z: 0.5 }],
    normals: [
      { x: -0.4472135954999579, z: 0.8944271909999159 },
      { x: 0.4472135954999579, z: -0.8944271909999159 },
      { x: 0.8944271909999159, z: 0.4472135954999579 },
      { x: -0.8944271909999159, z: -0.4472135954999579 },
    ],
    inside: [0, 0, 0, 0],
    riders: [
      { bone: "leftFoot", local: { x: 0, y: 0, z: 0 }, world: { x: 0, y: 0, z: 0 } },
      { bone: "rightFoot", local: { x: 0, y: 0, z: 0 }, world: { x: 1, y: 0, z: 0.5 } },
    ],
    through: [
      { kind: "side", p: 0, q: 1 },
      { kind: "side", p: 0, q: 1 },
      { kind: "cap", p: 0, q: 1 },
      { kind: "cap", p: 1, q: 0 },
    ],
  };
  // Variable 0 slides the right foot along x, variable 1 the left along z.
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [
    { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: ["rightFoot"] },
    { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftFoot"] },
  ];
  // The centre's own velocity per variable, given as columns.
  const columns: IAutoMovieVector3[] = [{ x: 0.3, y: 0, z: 0 }, { x: 0, y: 0, z: 0.1 }];

  test("equals each half-plane distance's change under each variable", () => {
    const bones = bonesAt({ leftFoot: { x: 0, y: 0, z: 0 }, rightFoot: { x: 1, y: 0, z: 0.5 } });
    const rows: number[][] = slopes(bones, motions, reading, columns);
    const h: number = 1e-6;
    const moved = [
      bonesAt({ leftFoot: { x: 0, y: 0, z: 0 }, rightFoot: { x: 1 + h, y: 0, z: 0.5 } }),
      bonesAt({ leftFoot: { x: 0, y: 0, z: h }, rightFoot: { x: 1, y: 0, z: 0.5 } }),
    ];
    reading.anchors.forEach((_, k: number): void => {
      const at = prepareHumanFitBalanceAt(reading, k);
      const before: number = at(bones, com);
      columns.forEach((v: IAutoMovieVector3, j: number): void => {
        const after: number = at(moved[j]!, { x: com.x + h * v.x, y: com.y, z: com.z + h * v.z });
        assert.ok(Math.abs((after - before) / h - rows[k]![j]!) < 1e-5, `plane ${k}, variable ${j}`);
      });
    });
  });

  test("projects the centre's velocity on fixed half-planes without riders", () => {
    const fixed: IHumanFitBalanceReading = { com, anchors: [{ x: 0, z: 0 }], normals: [{ x: 0.6, z: 0.8 }], inside: [0] };
    assert.deepEqual(slopes([], motions, fixed, [{ x: 1, y: 7, z: 1 }, { x: -2, y: 0, z: 0 }]), [[0.6 + 0.8, -1.2]]);
  });
});
