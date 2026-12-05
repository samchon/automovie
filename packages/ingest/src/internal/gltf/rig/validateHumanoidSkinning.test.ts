import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { validateHumanoidSkinning } from "./validateHumanoidSkinning";

describe("positive skin influence", (): void => {
  test("reports only nodes cited by positive weights even where unused joint slots are out of range", (): void => {
    assert.deepEqual(validateHumanoidSkinning(binding([1, 0, 0, 0])), new Set([3]));
  });

  test("distinguishes a dangling positive influence, a negative weight and a zero sum", (): void => {
    assert.throws(() => validateHumanoidSkinning(binding([1, 0.5, 0, 0])), /joint 250 outside skin 0/u);
    assert.throws(() => validateHumanoidSkinning(binding([1, -0.5, 0, 0])), /component 1 has negative skin weight/u);
    assert.throws(() => validateHumanoidSkinning(binding([0, 0, 0, 0])), /vertex 0 has no positive skin weight/u);
  });
});

function binding(weights: readonly [number, number, number, number]): Parameters<typeof validateHumanoidSkinning>[0] {
  const bytes: Uint8Array = new Uint8Array(20);
  bytes.set([1, 250, 250, 250]);
  const view: DataView = new DataView(bytes.buffer);
  weights.forEach((weight, index) => view.setFloat32(4 + 4 * index, weight, true));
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
