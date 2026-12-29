import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestJoints } from "../../../motion/AutoMovieIngestJoints";
import { AutoMovieIngestMotion } from "../../../motion/AutoMovieIngestMotion";
import type { IAutoMovieJointRig } from "../../../motion/IAutoMovieJointRig";
import { createMotionFixture } from "../../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../../test/ingest/encodeMotionFixture";
import { readGltfMotion } from "./readGltfMotion";

describe("readGltfMotion", (): void => {
  test("keeps the names of the nodes and declares nothing by them", (): void => {
    const fixture: createMotionFixture.IMotionFixture = createMotionFixture();
    const { nodes, declared } = readGltfMotion(encodeMotionFixture(fixture), {});
    assert.deepEqual(nodes.map(({ name }): string | null => name), fixture.nodes.map(({ name }): string => name));
    assert.equal(nodes.some((node): boolean => "matrix" in node), false);
    assert.deepEqual(declared, { pairs: [], channels: [], gaze: null });
    // A caller who trusts the names supplies its own rig convention.
    const callerRig: IAutoMovieJointRig = {
      parents: Object.fromEntries(
        createMotionFixture.BONES.map(
          ([bone, parent]): [string, string | null] => [bone, parent],
        ),
      ),
      main: new Set<string>(["hips", "spine", "head"]),
      namings: [
        {
          name: "fixture",
          jointOf: (name: string): string | undefined =>
            fixture.bones.has(name) ? name : undefined,
        },
      ],
    };
    assert.deepEqual(
      new Map(AutoMovieIngestJoints.propose(nodes, callerRig).map(({ joint, node }): [string, string] => [joint, node])),
      new Map([...fixture.bones].map(([bone, node]): [string, string] => [bone, `node_${node}`])),
    );
  });

  test("reads a motion whose mesh has a broken skin", (): void => {
    const bytes: Uint8Array = encodeMotionFixture(createMotionFixture(), {
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      skins: [{ joints: [0] }],
      nodes: [{ mesh: 0, skin: 0 }, ...createMotionFixture().nodes.slice(1).map((): object => ({}))],
    });
    assert.equal(readGltfMotion(bytes, {}).takes.length, 1);
  });

  test("gives the nodes of a file without an animation", (): void => {
    const { nodes, takes, reading } = readGltfMotion(
      new TextEncoder().encode('{"asset":{"version":"2.0"},"nodes":[{"name":"a"}]}'), {},
    );
    assert.deepEqual([nodes.map(({ name }): string | null => name), takes], [["a"], []]);
    assert.deepEqual(reading.findings.map(({ path }): string => path), ["animations"]);
  });

  test("reports a rotation that it brought to unit length and none for a clean file", (): void => {
    const fixture: createMotionFixture.IMotionFixture = createMotionFixture();
    assert.deepEqual(readGltfMotion(encodeMotionFixture(fixture), {}).reading.findings, []);
    fixture.nodes[0]!.rotation = [0, 0, 0, 0.5];
    const { nodes, reading } = readGltfMotion(encodeMotionFixture(fixture), {});
    assert.deepEqual(nodes[0]!.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(reading.findings.map(({ path }): string => path), ["nodes[0].rotation"]);
    assert.match(reading.findings[0]!.reason, /length 0\.5/u);
  });

  test("preserves VRM 1.0 and VRM 0.x declared roles through readGltf and prepare", (): void => {
    const fixture: createMotionFixture.IMotionFixture = createMotionFixture();
    const vrm1Bones: Record<string, { node: number }> = Object.fromEntries(
      [...fixture.bones].map(([bone, node]: [string, number]) => [bone, { node }]),
    );
    const vrm1Bytes: Uint8Array = encodeMotionFixture(fixture, {
      extensionsUsed: ["VRMC_vrm"],
      extensions: {
        VRMC_vrm: {
          specVersion: "1.0",
          humanoid: { humanBones: vrm1Bones },
        },
      },
    });
    const source1 = AutoMovieIngestMotion.readGltf(vrm1Bytes);
    assert.equal(source1.reading.findings.length, 0);
    assert.deepEqual(
      new Map(source1.declared.pairs.map(({ name, from }): [string, string] => [name, from])),
      new Map([...fixture.bones].map(([bone, node]): [string, string] => [bone, `node_${node}`])),
    );
    const prepared1 = AutoMovieIngestMotion.prepare({ source: source1, take: "clip_0" });
    assert.deepEqual(prepared1.declared.pairs, source1.declared.pairs);

    // VRM 0.x without `chest` preserves usable roles and reports missing required `chest`.
    const vrm0HumanBones: { bone: string; node: number }[] = [...fixture.bones]
      .filter(([bone]): boolean => bone !== "chest")
      .map(([bone, node]: [string, number]) => ({ bone, node }));
    const vrm0Bytes: Uint8Array = encodeMotionFixture(fixture, {
      extensionsUsed: ["VRM"],
      extensions: {
        VRM: {
          exporterVersion: "0.99",
          humanoid: { humanBones: vrm0HumanBones },
        },
      },
    });
    const source0 = AutoMovieIngestMotion.readGltf(vrm0Bytes);
    assert.equal(source0.declared.pairs.length, vrm0HumanBones.length);
    assert.ok(
      source0.reading.findings.some(
        ({ path, reason }): boolean =>
          path === "extensions.VRM.humanoid" && reason.includes("missing: chest."),
      ),
      JSON.stringify(source0.reading.findings),
    );
  });
});
