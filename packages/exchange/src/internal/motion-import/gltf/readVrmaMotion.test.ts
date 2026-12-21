import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionImport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestMotion } from "../../../motion/AutoMovieIngestMotion";
import { createMotionFixture, type IMotionFixture } from "../../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../../test/ingest/encodeMotionFixture";

type Extension = Record<string, unknown>;
type Bones = Record<string, { node: number }>;

/** The fixture with meaningless names, declared bones, a smile and a gaze. */
function declare(change: (extension: Extension, bones: Bones) => void = (): void => {}): Uint8Array {
  const fixture: IMotionFixture = createMotionFixture();
  const bones: Bones = Object.fromEntries(
    [...fixture.bones].map(([bone, node]: [AutoMovieHumanoidBone, number]) => [bone, { node }]),
  );
  for (const node of fixture.nodes) node.name = "n";
  const extra: number = fixture.nodes.length;
  for (let i: number = 0; i < 3; ++i) {
    fixture.nodes[fixture.bones.get("head")!]!.children.push(extra + i);
    fixture.nodes.push({ name: "", translation: [0, 0, 0], rotation: [0, 0, 0, 1], children: [] });
  }
  fixture.tracks.push(
    { node: extra, path: "translation", times: [0, 1], values: [0, 0, 0, 1, 0, 0] },
    { node: extra + 2, path: "rotation", times: [0, 1], values: [0, 0, 0, 1, 0, 1, 0, 0] },
  );
  const extension: Extension = {
    specVersion: "1.0",
    humanoid: { humanBones: bones },
    expressions: { preset: { happy: { node: extra } }, custom: { wink: { node: extra + 1 } } },
    lookAt: { node: extra + 2, offsetFromHeadBone: [0, 0.06, 0] },
  };
  change(extension, bones);
  return encodeMotionFixture(fixture, {
    extensionsUsed: ["VRMC_vrm_animation"],
    extensions: { VRMC_vrm_animation: extension },
  });
}

describe("readVrmaMotion", (): void => {
  test("maps declared bones of a skinless take and matches its GLB twin", (): void => {
    const vrma: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(declare());
    const glb: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(
      encodeMotionFixture(createMotionFixture()),
    );
    assert.deepEqual(vrma.expressions, [
      { name: "happy", kind: "preset", node: "node_17" },
      { name: "wink", kind: "custom", node: "node_18" },
    ]);
    assert.deepEqual(vrma.lookAt, { node: "node_19", offsetFromHeadBone: { x: 0, y: 0.06, z: 0 } });
    const [a, b]: IAutoMovieMotionImport.IPrepared[] = [vrma, glb].map((source) =>
      AutoMovieIngestMotion.prepare({ source, take: "clip_0", mapping: source.mapping, skeleton: "s", motionId: "m" }),
    );
    assert.deepEqual(a!.source, b!.source);
    assert.deepEqual(a!.motion, b!.motion);
    assert.deepEqual(a!.omitted, [
      { node: "node_17", path: "translation", reason: "expression" },
      { node: "node_19", path: "rotation", reason: "lookAt" },
    ]);
    // Reversing mapping order or shuffling VRMC_vrm_animation bone keys must keep source and motion identical.
    const reversed: IAutoMovieMotionImport.IPrepared = AutoMovieIngestMotion.prepare({
      source: vrma,
      take: "clip_0",
      mapping: [...vrma.mapping].reverse(),
      skeleton: "s",
      motionId: "m",
    });
    assert.deepEqual(reversed.source, b!.source);
    assert.deepEqual(reversed.motion, b!.motion);
    const shuffledVrma: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
      declare((extension: Extension, bones: Bones): void => {
        extension.humanoid = {
          humanBones: Object.fromEntries(Object.entries(bones).reverse()),
        };
      }),
    );
    const shuffled: IAutoMovieMotionImport.IPrepared = AutoMovieIngestMotion.prepare({
      source: shuffledVrma,
      take: "clip_0",
      mapping: shuffledVrma.mapping,
      skeleton: "s",
      motionId: "m",
    });
    assert.deepEqual(shuffled.source, b!.source);
    assert.deepEqual(shuffled.motion, b!.motion);
  });

  test("leaves the eyes to the gaze", (): void => {
    const { mapping }: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
      declare((_extension: Extension, bones: Bones): void => {
        bones.leftEye = { node: 18 };
      }),
    );
    assert.equal(mapping.length, 17);
    assert.ok(mapping.every(({ bone }): boolean => bone !== "leftEye"));
  });

  test("reads a file without bones, expressions or gaze", (): void => {
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
      declare((extension: Extension): void => {
        delete extension.humanoid;
        delete extension.expressions;
        delete extension.lookAt;
        extension.specVersion = "1.0-draft";
      }),
    );
    assert.deepEqual(source.mapping, []);
    assert.equal("expressions" in source, false);
    assert.equal("lookAt" in source, false);
  });

  const cases: readonly [string, (extension: Extension, bones: Bones) => void, RegExp][] = [
    ["an unknown version", (e: Extension): void => { e.specVersion = "2.0"; }, /specVersion "2.0" is unsupported/u],
    ["a missing required bone", (_e: Extension, b: Bones): void => { delete b.leftHand; }, /missing required humanoid bones: leftHand/u],
    ["a node with two bones", (_e: Extension, b: Bones): void => { b.chest = b.spine!; }, /to both/u],
    ["a bone outside its parent", (_e: Extension, b: Bones): void => { [b.leftFoot, b.rightFoot] = [b.rightFoot!, b.leftFoot!]; }, /must lie below/u],
    ["a gaze preset", (e: Extension): void => { e.expressions = { preset: { lookUp: { node: 0 } } }; }, /which belongs to lookAt/u],
    ["an unknown preset", (e: Extension): void => { e.expressions = { preset: { wink: { node: 0 } } }; }, /which VRM does not define/u],
    ["a custom copy of a preset", (e: Extension): void => { e.expressions = { custom: { happy: { node: 0 } } }; }, /repeats the preset name "happy"/u],
    ["an expression without a node", (e: Extension): void => { e.expressions = { custom: { wink: { node: 99 } } }; }, /wink.node does not resolve/u],
    ["a gaze without a node", (e: Extension): void => { e.lookAt = { node: 99 }; }, /lookAt.node does not resolve/u],
  ];
  for (const [title, change, reason] of cases)
    test(`refuses ${title}`, (): void => {
      assert.throws((): unknown => AutoMovieIngestMotion.readVrma(declare(change)), reason);
    });

  test("refuses a file without the extension", (): void => {
    assert.throws(
      (): unknown => AutoMovieIngestMotion.readVrma(encodeMotionFixture(createMotionFixture())),
      /extensions.VRMC_vrm_animation must be an object/u,
    );
  });
});
