import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestJoints } from "../../../motion/AutoMovieIngestJoints";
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
});
