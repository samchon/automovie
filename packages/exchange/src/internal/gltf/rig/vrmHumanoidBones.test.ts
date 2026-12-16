import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vrmHumanoidBones } from "./vrmHumanoidBones";

describe("vrmHumanoidBones", (): void => {
  test("uses VRM 1 slots over legacy metadata and orders them by code unit", (): void => {
    assert.deepEqual(
      vrmHumanoidBones(
        {
          extensions: {
            VRM: { humanoid: { humanBones: [{ bone: "hips", node: 0 }] } },
            VRMC_vrm: { humanoid: { humanBones: { leftThumbProximal: { node: 2 }, hips: { node: 1 } } } },
          },
        },
        [{}, {}, {}],
      ),
      [
        { bone: "hips", node: 1 },
        { bone: "leftThumbProximal", node: 2 },
      ],
    );
  });

  test("maps nothing for a document without VRM metadata", (): void => {
    assert.deepEqual(vrmHumanoidBones({}, [{}]), []);
    assert.deepEqual(vrmHumanoidBones({ extensions: { KHR_materials_unlit: {} } }, [{}]), []);
  });

  test("refuses an unknown VRM 1 slot or one that resolves to no node", (): void => {
    function vrm1(humanBones: unknown): Record<string, unknown> {
      return ({ extensions: { VRMC_vrm: { humanoid: { humanBones } } } });
    }
    assert.throws((): ReturnType<typeof vrmHumanoidBones> => vrmHumanoidBones(vrm1({ tail: { node: 0 } }), [{}]), {
      message: 'VRMC_vrm declares unknown humanoid bone "tail".',
    });
    assert.throws((): ReturnType<typeof vrmHumanoidBones> => vrmHumanoidBones(vrm1({ hips: { node: 1 } }), [{}]), {
      message: 'VRMC_vrm humanoid bone "hips" does not resolve to a node.',
    });
    assert.throws((): ReturnType<typeof vrmHumanoidBones> => vrmHumanoidBones(vrm1([]), [{}]), {
      message: "extensions.VRMC_vrm.humanoid.humanBones must be an object.",
    });
  });

  test("migrates legacy thumb addresses in author order and refuses aliases of one slot", (): void => {
    const document: ILegacyDocument = {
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
    assert.throws((): ReturnType<typeof vrmHumanoidBones> => vrmHumanoidBones(document, [{}, {}, {}]), {
      message: "VRM humanoid entry 3 has an unknown, duplicate or dangling bone mapping.",
    });
  });

  test("refuses a legacy entry with an unknown bone or a dangling node", (): void => {
    function vrm0(entry: unknown): Record<string, unknown> {
      return ({ extensions: { VRM: { humanoid: { humanBones: [entry] } } } });
    }
    for (const entry of [{ bone: "tail", node: 0 }, { bone: 4, node: 0 }, { bone: "hips", node: 1 }])
      assert.throws((): ReturnType<typeof vrmHumanoidBones> => vrmHumanoidBones(vrm0(entry), [{}]), {
        message: "VRM humanoid entry 0 has an unknown, duplicate or dangling bone mapping.",
      });
  });
});

interface ILegacyDocument extends Record<string, unknown> {
  extensions: {
    VRM: {
      humanoid: {
        humanBones: Array<{ bone: string; node: number }>;
      };
    };
  };
}
