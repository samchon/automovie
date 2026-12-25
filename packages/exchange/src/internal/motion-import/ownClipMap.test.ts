import type { IAutoMovieClipMap } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieIngestMotion } from "../../motion/AutoMovieIngestMotion";
import { encodeMotionFixture } from "../test/ingest/encodeMotionFixture";

test("a take of a crane plays on the crane of its own file by the names of the nodes", (): void => {
  // A column that turns, a boom that slides on it and a hook.
  const bytes: Uint8Array = encodeMotionFixture({
    nodes: ["Base", "Column", "Boom", "Hook"].map((name, index, { length }) => ({
      name, translation: index ? [0, index, 0] : [1, 2, 3], rotation: [0, 0, 0, 1], children: index + 1 < length ? [index + 1] : [],
    })),
    tracks: [
      { node: 0, path: "translation", times: [0, 1], values: [1, 2, 3, 4, 2, 3], interpolation: "LINEAR" },
      { node: 1, path: "rotation", times: [0, 1], values: [0, 0, 0, 1, 0, 1, 0, 0], interpolation: "LINEAR" },
      { node: 2, path: "translation", times: [0, 1], values: [0, 2, 0, 0, 2, 2], interpolation: "LINEAR" },
    ],
  });
  const map: IAutoMovieClipMap = AutoMovieIngestMotion.ownMap(
    AutoMovieIngestMotion.prepare({ source: AutoMovieIngestMotion.readGltf(bytes), take: "clip_0" }));
  assert.deepEqual(map.pairs, ["node_0", "node_1", "node_2", "node_3"].map((id) => ({ from: id, to: id, align: "attitude" })));
  // The boom slides below its column, and the topmost node carries the model.
  assert.deepEqual(map.slides, [{ from: "node_2", to: "node_2", scale: 1 }]);
  assert.deepEqual([map.place.root.position, map.scale, map.pace], [{ x: 1, y: 2, z: 3 }, 1, 1]);
  const { place, pairs }: IAutoMovieClipMap = AutoMovieIngestMotion.ownMap({ clip: { id: "none", name: null, duration: 0, loop: "none", tracks: [] }, links: [] });
  assert.deepEqual([place.root.position, pairs], [{ x: 0, y: 0, z: 0 }, []]);
});

test("selects the articulated skeleton root when a static sibling mesh precedes it, keeping angled rest poses", (): void => {
  // node_0 is a static mesh sibling; node_1 -> node_2 is an angled-rest-pose (e.g., A-pose or boom) chain.
  const angle: number = Math.PI / 4;
  const rotZ: [number, number, number, number] = [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
  const bytes: Uint8Array = encodeMotionFixture({
    nodes: [
      { name: "MeshNode", translation: [0, 0, 0], rotation: [0, 0, 0, 1], children: [] },
      { name: "Root", translation: [0, 1, 0], rotation: [0, 0, 0, 1], children: [2] },
      { name: "Arm", translation: [0.3, 0.4, 0], rotation: rotZ, children: [] },
    ],
    tracks: [
      { node: 1, path: "translation", times: [0, 1], values: [0, 1, 0, 1, 1, 0], interpolation: "LINEAR" },
      { node: 2, path: "rotation", times: [0, 1], values: [...rotZ, 0, 0, 0, 1], interpolation: "LINEAR" },
    ],
  });
  const prepared = AutoMovieIngestMotion.prepare({
    source: AutoMovieIngestMotion.readGltf(bytes),
    take: "clip_0",
  });
  const map: IAutoMovieClipMap = AutoMovieIngestMotion.ownMap(prepared);
  assert.equal(map.carrier, "node_1");
  assert.deepEqual(map.place.root.position, { x: 0, y: 1, z: 0 });
  assert.deepEqual(prepared.links[2]!.rest.rotation, {
    x: rotZ[0],
    y: rotZ[1],
    z: rotZ[2],
    w: rotZ[3],
  });
});
