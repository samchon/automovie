import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IHumanoidSlot } from "./IHumanoidSlot";
import { vrmHumanoidBones } from "./vrmHumanoidBones";

function read(document: Record<string, unknown>, nodes: number): { slots: IHumanoidSlot[]; paths: string[] } {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const slots: IHumanoidSlot[] = vrmHumanoidBones(document, new Array<unknown>(nodes).fill({}), findings);
  return { slots, paths: findings.map(({ path }): string => path) };
}

describe("vrmHumanoidBones", (): void => {
  test("uses VRM 1 slots over legacy metadata and orders them by code unit", (): void => {
    assert.deepEqual(
      read(
        {
          extensions: {
            VRM: { humanoid: { humanBones: [{ bone: "hips", node: 0 }] } },
            VRMC_vrm: { humanoid: { humanBones: { leftThumbProximal: { node: 2 }, hips: { node: 1 } } } },
          },
        },
        3,
      ),
      {
        slots: [
          { bone: "hips", node: 1 },
          { bone: "leftThumbProximal", node: 2 },
        ],
        paths: [],
      },
    );
  });

  test("maps nothing for a document without VRM metadata", (): void => {
    assert.deepEqual(read({}, 1), { slots: [], paths: [] });
    assert.deepEqual(read({ extensions: { KHR_materials_unlit: {} } }, 1), { slots: [], paths: [] });
  });

  test("leaves out an unknown VRM 1 slot or one that resolves to no node", (): void => {
    const path: string = "extensions.VRMC_vrm.humanoid.humanBones";
    const spine: object = { spine: { node: 0 } };
    for (const [humanBones, place] of [
      [{ tail: { node: 0 }, ...spine }, `${path}.tail`],
      [{ hips: { node: 1 }, ...spine }, `${path}.hips.node`],
      [{ hips: 4, ...spine }, `${path}.hips`],
    ] as const)
      assert.deepEqual(read({ extensions: { VRMC_vrm: { humanoid: { humanBones } } } }, 1), {
        slots: [{ bone: "spine", node: 0 }],
        paths: [place],
      });
    assert.deepEqual(read({ extensions: { VRMC_vrm: { humanoid: { humanBones: [] } } } }, 1), { slots: [], paths: [path] });
  });

  test("migrates legacy thumb addresses in author order and keeps the first alias of one slot", (): void => {
    const humanBones: object[] = [
      { bone: "leftThumbIntermediate", node: 2 },
      { bone: "hips", node: 0 },
      { bone: "leftThumbProximal", node: 1 },
      { bone: "spine", node: -1 },
      { bone: "leftThumbMetacarpal", node: 2 },
    ];
    // An exporter marks an absent bone with node -1, which is no fault.
    assert.deepEqual(read({ extensions: { VRM: { humanoid: { humanBones } } } }, 3), {
      slots: [
        { bone: "leftThumbProximal", node: 2 },
        { bone: "hips", node: 0 },
        { bone: "leftThumbMetacarpal", node: 1 },
      ],
      paths: ["extensions.VRM.humanoid.humanBones[4]"],
    });
  });

  test("leaves out a legacy entry with an unknown bone or a dangling node", (): void => {
    const path: string = "extensions.VRM.humanoid.humanBones";
    for (const [entry, place] of [
      [{ bone: "tail", node: 0 }, `${path}[0].bone`],
      [{ bone: 4, node: 0 }, `${path}[0].bone`],
      [{ bone: "hips", node: 1 }, `${path}[0].node`],
    ] as const)
      assert.deepEqual(read({ extensions: { VRM: { humanoid: { humanBones: [entry, { bone: "spine", node: 0 }] } } } }, 1), {
        slots: [{ bone: "spine", node: 0 }],
        paths: [place],
      });
    assert.deepEqual(read({ extensions: { VRM: {} } }, 1).paths, ["extensions.VRM.humanoid"]);
  });
});
