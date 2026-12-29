import type { IAutoMovieMotionImport } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestMotion } from "../../../motion/AutoMovieIngestMotion";
import { createMotionFixture } from "../../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../../test/ingest/encodeMotionFixture";

type Extension = Record<string, unknown>;
type Bones = Record<string, { node: number }>;

/** The fixture with meaningless names, declared bones, a smile and a gaze. */
function declare(change: (extension: Extension, bones: Bones) => void = (): void => {}): Uint8Array {
  const fixture: createMotionFixture.IMotionFixture = createMotionFixture();
  const bones: Bones = Object.fromEntries(
    [...fixture.bones].map(([bone, node]: [string, number]) => [bone, { node }]),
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
  test("gives the bones, expressions and gaze that the file declares", (): void => {
    const vrma: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(declare());
    const { bones } = createMotionFixture();
    assert.deepEqual(new Map(vrma.declared.pairs.map(({ from, name }): [string, string] => [name, from])), new Map([...bones].map(([bone, node]): [string, string] => [bone, `node_${node}`])));
    assert.deepEqual(vrma.declared.channels, [
      { node: "node_17", path: "translation", component: 0, name: "happy" },
      { node: "node_18", path: "translation", component: 0, name: "wink" },
    ]);
    assert.deepEqual(vrma.declared.gaze, { node: "node_19", offsetFromHeadBone: { x: 0, y: 0.06, z: 0 } });
    // The order in which a file lists its bones says nothing.
    const shuffled: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
      declare((extension: Extension, own: Bones): void => {
        extension.humanoid = { humanBones: Object.fromEntries(Object.entries(own).reverse()) };
      }),
    );
    assert.deepEqual(shuffled.declared, vrma.declared);
    // The tracks of expressions and gaze stay in the take.
    const { clip, declared } = AutoMovieIngestMotion.prepare({ source: vrma, take: "clip_0" });
    assert.deepEqual([clip, declared], [vrma.takes[0], vrma.declared]);
  });

  test("leaves the eyes to the gaze", (): void => {
    const { pairs }: IAutoMovieMotionImport.IDeclared = AutoMovieIngestMotion.readVrma(
      declare((_extension: Extension, bones: Bones): void => {
        bones.leftEye = { node: 18 };
      }),
    ).declared;
    assert.equal(pairs.length, 17);
    assert.ok(pairs.every(({ name }): boolean => name !== "leftEye"));
  });

  test("reads a file without bones, expressions or gaze", (): void => {
    const { declared }: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
      declare((extension: Extension): void => {
        delete extension.humanoid;
        delete extension.expressions;
        delete extension.lookAt;
        extension.specVersion = "1.0-draft";
      }),
    );
    assert.deepEqual(declared, { pairs: [], channels: [], gaze: null });
  });

  const PATH: string = "extensions.VRMC_vrm_animation";
  /** What each defect leaves of the seventeen bones and two expressions. */
  const cases: readonly [string, (extension: Extension, bones: Bones) => void, string[], number, number][] = [
    ["a missing version", (e: Extension): void => { delete e.specVersion; }, ["specVersion"], 17, 2],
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
      assert.equal(source.declared.pairs.length, bones);
      assert.equal(source.declared.channels.length, expressions);
    });

  test("reports VRMA scale and non-hips translation tracks while preserving usable data", (): void => {
    const fixture: createMotionFixture.IMotionFixture = createMotionFixture();
    const bones: Bones = Object.fromEntries(
      [...fixture.bones].map(([bone, node]: [string, number]) => [bone, { node }]),
    );
    const spineNode: number = fixture.bones.get("spine")!;
    const hipsNode: number = fixture.bones.get("hips")!;
    fixture.tracks.push(
      { node: hipsNode, path: "scale", times: [0, 1], values: [1, 1, 1, 2, 2, 2] },
      { node: spineNode, path: "translation", times: [0, 1], values: [0, 0, 0, 0, 0.2, 0] },
    );
    const bytes: Uint8Array = encodeMotionFixture(fixture, {
      extensionsUsed: ["VRMC_vrm_animation"],
      extensions: {
        VRMC_vrm_animation: {
          specVersion: "1.0",
          humanoid: { humanBones: bones },
        },
      },
    });
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(bytes);
    assert.equal(source.takes.length, 1);
    assert.equal(source.declared.pairs.length, fixture.bones.size);
    assert.equal(source.reading.findings.length, 2, JSON.stringify(source.reading.findings));
    assert.ok(
      source.reading.findings.some(({ reason }): boolean =>
        reason.includes('bone "hips"') && reason.includes("scale"),
      ),
    );
    assert.ok(
      source.reading.findings.some(({ reason }): boolean =>
        reason.includes('bone "spine"') && reason.includes("translation"),
      ),
    );
  });

  test("declares nothing where the extension is missing or no object", (): void => {
    for (const [root, places] of [[{}, [PATH]], [{ extensions: { VRMC_vrm_animation: [] } }, [PATH, PATH]]] as const) {
      const { declared, takes, reading }: IAutoMovieMotionImport = AutoMovieIngestMotion.readVrma(
        encodeMotionFixture(createMotionFixture(), root),
      );
      assert.equal(takes.length, 1);
      assert.deepEqual(declared, { pairs: [], channels: [], gaze: null });
      assert.deepEqual(reading.findings.map(({ path }): string => path), places);
    }
  });
});
