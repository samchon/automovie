import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { gltfHumanoidBones } from "./gltfHumanoidBones";
import { vrmHumanoidBones } from "./vrmHumanoidBones";

describe("authored humanoid slot mapping", (): void => {
  test("takes the first eligible name in node order across skin inventories", (): void => {
    assert.deepEqual(
      gltfHumanoidBones(
        [
          { name: "Hips" },
          { name: "Spine" },
          { name: "pelvis" },
          { name: "Spine" },
          { name: "UnmappedCloth" },
          {},
        ],
        [{ joints: [5, 3, 4] }, { joints: [2, 1] }],
      ),
      [{ bone: "spine", node: 1 }, { bone: "hips", node: 2 }],
    );
  });

  test("uses VRM 1 slots over legacy metadata and orders declarations by code unit", (): void => {
    assert.deepEqual(
      vrmHumanoidBones({
        extensions: {
          VRM: { humanoid: { humanBones: [{ bone: "hips", node: 0 }] } },
          VRMC_vrm: {
            humanoid: {
              humanBones: { leftThumbProximal: { node: 2 }, hips: { node: 1 } },
            },
          },
        },
      }, [{}, {}, {}]),
      [{ bone: "hips", node: 1 }, { bone: "leftThumbProximal", node: 2 }],
    );
    assert.deepEqual(vrmHumanoidBones({}, [{}]), []);
  });

  test("migrates legacy thumb addresses in author order and refuses aliases of the same slot", (): void => {
    const document = {
      extensions: {
        VRM: {
          humanoid: {
            humanBones: [
              { bone: "leftThumbIntermediate", node: 2 },
              { bone: "hips", node: 0 },
              { bone: "leftThumbProximal", node: 1 },
            ],
          },
        },
      },
    };
    assert.deepEqual(vrmHumanoidBones(document, [{}, {}, {}]), [
      { bone: "leftThumbProximal", node: 2 },
      { bone: "hips", node: 0 },
      { bone: "leftThumbMetacarpal", node: 1 },
    ]);
    document.extensions.VRM.humanoid.humanBones.push({ bone: "leftThumbMetacarpal", node: 2 });
    assert.throws(() => vrmHumanoidBones(document, [{}, {}, {}]), /entry 3.*duplicate/u);
  });
});
