import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { validateHumanoidSkinning } from "./validateHumanoidSkinning";

describe("positive skin influence", (): void => {
  test("reports only nodes cited by positive weights even where unused joint slots are out of range", (): void => {
    assert.deepEqual(validateHumanoidSkinning(binding([1, 0, 0, 0])), new Set([3]));
  });

  test("distinguishes a dangling positive influence, a negative weight and a zero sum", (): void => {
    assert.throws((): ReturnType<typeof validateHumanoidSkinning> => validateHumanoidSkinning(binding([1, 0.5, 0, 0])), /joint 250 outside skin 0/u);
    assert.throws((): ReturnType<typeof validateHumanoidSkinning> => validateHumanoidSkinning(binding([1, -0.5, 0, 0])), /component 1 has negative skin weight/u);
    assert.throws((): ReturnType<typeof validateHumanoidSkinning> => validateHumanoidSkinning(binding([0, 0, 0, 0])), /vertex 0 has no positive skin weight/u);
  });

  test("admits normalized unsigned-byte and unsigned-short weights with either joint width", (): void => {
    for (const [jointType, weightType] of [
      [5121, 5121],
      [5123, 5123],
      [5121, 5123],
    ] as const) {
      const jointBytes: number = jointType === 5121 ? 4 : 8;
      const weightBytes: number = weightType === 5121 ? 4 : 8;
      const bytes: Uint8Array = new Uint8Array(jointBytes + weightBytes);
      const view: DataView = new DataView(bytes.buffer);
      // Joint slot 1, then a full weight on component 0 only.
      if (jointType === 5121) view.setUint8(0, 1);
      else view.setUint16(0, 1, true);
      if (weightType === 5121) view.setUint8(jointBytes, 255);
      else view.setUint16(jointBytes, 65535, true);
      const props: Parameters<typeof validateHumanoidSkinning>[0] = binding([1, 0, 0, 0]);
      assert.deepEqual(
        validateHumanoidSkinning({
          ...props,
          source: {
            accessors: [
              { count: 1 },
              { bufferView: 0, componentType: jointType, type: "VEC4", count: 1 },
              { bufferView: 1, componentType: weightType, normalized: true, type: "VEC4", count: 1 },
            ],
            bufferViews: [
              { buffer: 0, byteLength: jointBytes },
              { buffer: 0, byteOffset: jointBytes, byteLength: weightBytes },
            ],
            payloads: [bytes],
          },
        }),
        new Set([3]),
      );
    }
  });

  test("refuses a skin without a render mesh", (): void => {
    assert.throws((): ReturnType<typeof validateHumanoidSkinning> => validateHumanoidSkinning({ ...binding([1, 0, 0, 0]), nodes: [{ skin: 0 }] }), {
      message: "nodes[0] binds a skin without a render mesh.",
    });
  });

  test("refuses a primitive without joint or weight attributes by path", (): void => {
    for (const attribute of ["JOINTS_0", "WEIGHTS_0"] as const) {
      const props: Parameters<typeof validateHumanoidSkinning>[0] = binding([1, 0, 0, 0]);
      const attributes: Record<string, number> = { JOINTS_0: 1, WEIGHTS_0: 2, POSITION: 0 };
      delete attributes[attribute];
      assert.throws(
        (): ReturnType<typeof validateHumanoidSkinning> => validateHumanoidSkinning({ ...props, meshes: [{ primitives: [{ attributes }] }] }),
        new RegExp(`meshes\\[0\\]\\.primitives\\[0\\]\\.attributes\\.${attribute}`, "u"),
      );
    }
  });

  test("refuses joints and weights that are not count-matched, normalized VEC4 accessors", (): void => {
    const props: Parameters<typeof validateHumanoidSkinning>[0] = binding([1, 0, 0, 0]);
    const position: Record<string, unknown> = { count: 1 };
    const joints: Record<string, unknown> = { bufferView: 0, componentType: 5121, type: "VEC4", count: 1 };
    const weights: Record<string, unknown> = { bufferView: 1, componentType: 5126, type: "VEC4", count: 1 };
    const message: string =
      "Skinned primitive 0:0 needs count-matched JOINTS_0 and normalized WEIGHTS_0 VEC4 accessors.";
    for (const accessors of [
      // Weights for more vertices than POSITION has.
      [position, joints, { ...weights, count: 2 }],
      // Unsigned-byte weights must be normalized.
      [position, joints, { ...weights, componentType: 5121 }],
      // Joints must be VEC4.
      [position, { ...joints, type: "VEC3" }, weights],
    ])
      assert.throws((): ReturnType<typeof validateHumanoidSkinning> => validateHumanoidSkinning({ ...props, source: { ...props.source, accessors } }), { message });
  });
});

function binding(weights: readonly [number, number, number, number]): Parameters<typeof validateHumanoidSkinning>[0] {
  const bytes: Uint8Array = new Uint8Array(20);
  bytes.set([1, 250, 250, 250]);
  const view: DataView = new DataView(bytes.buffer);
  weights.forEach((weight: number, index: number): void => view.setFloat32(4 + 4 * index, weight, true));
  return {
    nodes: [{ mesh: 0, skin: 0 }, {}, {}, {}],
    meshes: [{ primitives: [{ attributes: { JOINTS_0: 1, WEIGHTS_0: 2, POSITION: 0 } }] }],
    skins: [{ joints: [1, 3] }],
    source: {
      accessors: [
        { count: 1 },
        { bufferView: 0, componentType: 5121, type: "VEC4", count: 1 },
        { bufferView: 1, componentType: 5126, type: "VEC4", count: 1 },
      ],
      bufferViews: [
        { buffer: 0, byteLength: 4 },
        { buffer: 0, byteOffset: 4, byteLength: 16 },
      ],
      payloads: [bytes],
    },
  };
}
