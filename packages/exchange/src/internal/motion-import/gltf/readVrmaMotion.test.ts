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

  const PATH: string = "extensions.VRMC_vrm_animation";
  /** What each defect leaves of the seventeen bones and two expressions. */
  const cases: readonly [string, (extension: Extension, bones: Bones) => void, string[], number, number][] = [
    ["an unknown version", (e: Extension): void => { e.specVersion = "2.0"; }, ["specVersion"], 17, 2],
    ["a missing required bone", (_e: Extension, b: Bones): void => { delete b.leftHand; }, ["humanoid"], 16, 2],
    // The spine shares the node of the chest, so it is left out and then missing.
    ["a node with two bones", (_e: Extension, b: Bones): void => { b.chest = b.spine!; }, ["humanoid", "humanoid"], 16, 2],
    ["two bones outside their parents", (_e: Extension, b: Bones): void => { [b.leftFoot, b.rightFoot] = [b.rightFoot!, b.leftFoot!]; }, ["humanoid", "humanoid"], 17, 2],
    ["a gaze preset", (e: Extension): void => { e.expressions = { preset: { lookUp: { node: 0 } } }; }, ["expressions.preset.lookUp"], 17, 0],
    ["an unknown preset", (e: Extension): void => { e.expressions = { preset: { wink: { node: 0 } } }; }, ["expressions.preset.wink"], 17, 0],
    ["a custom copy of a preset", (e: Extension): void => { e.expressions = { custom: { happy: { node: 0 } } }; }, ["expressions.custom.happy"], 17, 0],
    ["an expression without a node", (e: Extension): void => { e.expressions = { custom: { wink: { node: 99 } } }; }, ["expressions.custom.wink.node"], 17, 0],
    ["a gaze without a node", (e: Extension): void => { e.lookAt = { node: 99 }; }, ["lookAt.node"], 17, 2],
  ];
  for (const [title, change, places, bones, expressions] of cases)
    test(`tells ${title} and reads the rest`, (): void => {
      const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(declare(change));
      assert.deepEqual(
        source.reading.findings.map(({ path }): string => path),
        places.map((place: string): string => `${PATH}.${place}`),
      );
      assert.equal(source.takes.length, 1);
      assert.equal(source.mapping.length, bones);
      assert.equal(source.expressions?.length ?? 0, expressions);
    });

  test("proposes the bones by name where the extension is missing or no object", (): void => {
    const names: Map<string, string> = new Map(
      [...createMotionFixture().bones].map(([bone, node]): [string, string] => [bone, `node_${node}`]),
    );
    for (const [root, places] of [[{}, [PATH]], [{ extensions: { VRMC_vrm_animation: [] } }, [PATH, PATH]]] as const) {
      const { mapping, takes, reading }: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
        encodeMotionFixture(createMotionFixture(), root),
      );
      assert.equal(takes.length, 1);
      assert.deepEqual(new Map(mapping.map(({ bone, node }): [string, string] => [bone, node])), names);
      assert.deepEqual(reading.findings.map(({ path }): string => path), places);
    }
  });
});
