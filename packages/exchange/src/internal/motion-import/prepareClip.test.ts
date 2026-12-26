import type { IAutoMovieExternalMotionSource, IAutoMovieMotionImport } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestMotion } from "../../motion/AutoMovieIngestMotion";
import type { createMotionFixture } from "../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../test/ingest/encodeMotionFixture";

/** A rider and a horse, each below a static node, in numbers that a 32-bit file holds exactly. */
const NODES: readonly createMotionFixture.INode[] = [
  { name: "Set", translation: [0, 0, 1], rotation: [0, 1, 0, 0], children: [1] },
  { name: "Horse", translation: [0, 1.5, 0], rotation: [0, 0, 0, 1], children: [2] },
  { name: "Neck", translation: [0, 0.5, 0.75], rotation: [0, 0, 0, 1], children: [] },
  { name: "Rider", translation: [0, 2.5, 1], rotation: [0, 0, 0, 1], children: [4] },
  { name: "Arm", translation: [0.25, 0.5, 0], rotation: [0, 0, 1, 0], children: [] },
];
const TRACKS: readonly createMotionFixture.ITrack[] = [
  { node: 1, path: "translation", times: [0, 0.5], values: [0, 1.5, 0, 0, 1.75, 2], interpolation: "LINEAR" },
  { node: 2, path: "rotation", times: [0, 1], values: [0, 0, 0, 1, 1, 0, 0, 0], interpolation: "STEP" },
  { node: 4, path: "scale", times: [0, 0.25, 1], values: [1, 1, 1, 2, 1, 1, 1, 1, 0.5] },
  { node: 3, path: "translation", times: [0, 1], values: [0, 0, 0, 0, 2.5, 1, 0, 1, 0, 0, 1, 0, 0, 3, 1, 0, 0, 0], interpolation: "CUBICSPLINE" },
];
const encode = (nodes: readonly createMotionFixture.INode[] = NODES, tracks: readonly createMotionFixture.ITrack[] = TRACKS): Uint8Array =>
  encodeMotionFixture({ nodes: [...nodes], tracks: [...tracks] });
const prepare = (bytes: Uint8Array, change: Partial<IAutoMovieMotionImport.ISelection> = {}): IAutoMovieMotionImport.IPrepared =>
  AutoMovieIngestMotion.prepare({ source: AutoMovieIngestMotion.readGltf(bytes), take: "clip_0", ...change });

describe("prepareClip", (): void => {
  test("gives every track with the times, values and law of the file", (): void => {
    const { clip, findings } = prepare(encode());
    assert.deepEqual(findings, []);
    assert.equal(clip.duration, 1);
    assert.deepEqual(clip.tracks, TRACKS.map(({ node, path, times, values, interpolation }) => ({
      channel: { kind: "node", node: `node_${node}`, path }, times, values, interpolation: (interpolation ?? "LINEAR").toLowerCase(),
    })));
  });

  test("gives the whole tree of two bodies, static nodes too, in one record", (): void => {
    const { links, declared } = prepare(encode());
    assert.deepEqual(links, NODES.map(({ translation: [x, y, z], rotation: [qx, qy, qz, qw] }, index) => {
      const parent: number = NODES.findIndex(({ children }) => children.includes(index));
      return {
        id: `node_${index}`, parent: parent < 0 ? null : `node_${parent}`,
        rest: { translation: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw }, scale: { x: 1, y: 1, z: 1 } },
      };
    }));
    assert.deepEqual(declared, { pairs: [], channels: [], gaze: null });
  });

  test("reads no meaning out of names", (): void => {
    const [one, other] = [prepare(encode()), prepare(encode(NODES.map((node, index) => ({ ...node, name: index ? "leftUpperLeg" : "" }))))];
    assert.deepEqual([other.clip, other.links, other.declared, other.receipt.key], [one.clip, one.links, one.declared, one.receipt.key]);
  });

  test("tells a pinned file that is another one with both digests and gives the take at hand", (): void => {
    const pinned: Uint8Array = encode();
    const { digest, byteLength } = AutoMovieIngestMotion.readGltf(pinned).reading;
    const file: IAutoMovieExternalMotionSource = { path: "motion/ride.glb", digest, byteLength };
    assert.deepEqual(prepare(pinned, { file }).findings, []);
    const moved: createMotionFixture.ITrack = { ...TRACKS[0]!, values: [0, 1.5, 0, 0, 1.75, 4] };
    const bytes: Uint8Array = encode(NODES, [moved, ...TRACKS.slice(1)]);
    const prepared: IAutoMovieMotionImport.IPrepared = prepare(bytes, { file });
    assert.deepEqual(prepared.clip.tracks[0]!.values, moved.values);
    assert.deepEqual(prepared.findings.map(({ path }) => path), ["file"]);
    for (const one of [digest, AutoMovieIngestMotion.readGltf(bytes).reading.digest]) assert.ok(prepared.findings[0]!.reason.includes(one));
  });

  test("lets a body rest where the file lacks the take", (): void => {
    const { clip, links, findings } = prepare(encode(), { take: "clip_9" });
    assert.deepEqual([clip, links.length], [{ id: "clip_9", name: null, duration: 0, loop: "none", tracks: [] }, NODES.length]);
    assert.deepEqual(findings, [{ path: "take", reason: 'The file has no take "clip_9". Its takes are clip_0, so nothing moves.' }]);
  });

  test("shares nothing with the source", (): void => {
    const source: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(encode());
    const prepared: IAutoMovieMotionImport.IPrepared = AutoMovieIngestMotion.prepare({ source, take: "clip_0" });
    const before: IAutoMovieMotionImport.IPrepared = structuredClone(prepared);
    source.takes[0]!.tracks[0]!.values.fill(9);
    source.nodes[1]!.transform.translation.y = 9;
    source.reading.findings.push({ path: "later", reason: "" });
    source.declared.pairs.push({ from: "node_0", name: "later" });
    assert.deepEqual(prepared, before);
  });
});
